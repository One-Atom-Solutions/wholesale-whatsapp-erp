import { Problem } from "./i18n.ts";
import { limitsOf } from "./plans.ts";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";

export type User = { id: number; tenant_id: number; name: string; role: "owner" | "staff"; shop: string; slug: string };

export const SESSION_DAYS = 30;
const MAX_TRIES = 5;
const sha = (token: string) => createHash("sha256").update(token).digest("hex");

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

function passwordMatches(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(scryptSync(password, salt, 32), Buffer.from(hash, "hex"));
}

// The owner counts as a user too.
async function checkSeats(db: PGlite, tenant: number) {
  const res = await db.query<{ plan: string; custom_replies: number; users: number }>(
    `select plan, custom_replies, (select count(*) from users where tenant_id = t.id and active)::int as users from tenants t where id = $1`,
    [tenant],
  );
  const { plan, custom_replies, users } = res.rows[0];
  const n = limitsOf(plan, custom_replies).users;
  if (users >= n) throw new Problem("Your plan allows {n} users.", { n });
}

// Accepts 0300-1234567, 0300 1234567 or +92 300 1234567.
export function phoneNumber(value: unknown) {
  const phone = String(value ?? "").replace(/[\s-]/g, "").replace(/^(\+92|0092)/, "0");
  if (!/^03\d{9}$/.test(phone)) throw new Problem("Write the mobile number like this: 03XXXXXXXXX");
  return phone;
}

function checkPassword(password: string) {
  if (password.length < 8 || password.length > 100) throw new Problem("Use a password of at least 8 characters.");
}

function checkPerson(name: string, password: string) {
  if (!name.trim() || name.trim().length > 60) throw new Problem("Enter a name (up to 60 characters).");
  checkPassword(password);
}

const duplicatePhone = (e: unknown) =>
  String(e).includes("users_phone") ? new Problem("This number already has an account.") : e;

type Signup = { shop: string; name: string; phone: string; password: string };

export async function registerShop(db: PGlite, input: Signup) {
  const shop = input.shop.trim();
  if (!shop || shop.length > 80) throw new Problem("Enter the shop name (up to 80 characters).");
  checkPerson(input.name, input.password);
  const phone = phoneNumber(input.phone);
  const base = shop.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "shop";
  const slug = `${base}-${randomBytes(2).toString("hex")}`;
  try {
    const res = await db.query<{ id: number }>(
      `with t as (insert into tenants (name, slug) values ($1, $2) returning id)
       insert into users (tenant_id, name, phone, password_hash, role)
       select id, $3, $4, $5, 'owner' from t returning id`,
      [shop, slug, input.name.trim(), phone, hashPassword(input.password)],
    );
    return res.rows[0].id;
  } catch (e) {
    throw duplicatePhone(e);
  }
}

export async function addStaff(db: PGlite, owner: User, input: { name: string; phone: string; password: string }) {
  if (owner.role !== "owner") throw new Problem("Only the shop owner can do this.");
  checkPerson(input.name, input.password);
  await checkSeats(db, owner.tenant_id);
  try {
    await db.query(
      `insert into users (tenant_id, name, phone, password_hash, role) values ($1, $2, $3, $4, 'staff')`,
      [owner.tenant_id, input.name.trim(), phoneNumber(input.phone), hashPassword(input.password)],
    );
  } catch (e) {
    throw duplicatePhone(e);
  }
}

export async function setStaffActive(db: PGlite, owner: User, id: number, active: boolean) {
  if (owner.role !== "owner") throw new Problem("Only the shop owner can do this.");
  if (active) await checkSeats(db, owner.tenant_id);
  const res = await db.query(
    `update users set active = $3 where id = $1 and tenant_id = $2 and role = 'staff' returning id`,
    [id, owner.tenant_id, active],
  );
  if (res.rows.length === 0) throw new Problem("Staff member not found.");
  if (!active) await db.query(`delete from sessions where user_id = $1`, [id]);
}

// The owner gives a staff member a new password. Their open sessions end.
export async function setStaffPassword(db: PGlite, owner: User, id: number, password: string) {
  if (owner.role !== "owner") throw new Problem("Only the shop owner can do this.");
  checkPassword(password);
  const res = await db.query(
    `update users set password_hash = $3, failed_logins = 0, locked_until = null where id = $1 and tenant_id = $2 and role = 'staff' returning id`,
    [id, owner.tenant_id, hashPassword(password)],
  );
  if (res.rows.length === 0) throw new Problem("Staff member not found.");
  await db.query(`delete from sessions where user_id = $1`, [id]);
}

// Changing your own password signs out every other device.
export async function changePassword(db: PGlite, user: User, current: string, password: string, token: string) {
  checkPassword(password);
  const res = await db.query<{ password_hash: string }>(`select password_hash from users where id = $1`, [user.id]);
  if (!passwordMatches(current, res.rows[0].password_hash)) throw new Problem("The current password is wrong.");
  await db.query(`update users set password_hash = $2 where id = $1`, [user.id, hashPassword(password)]);
  await db.query(`delete from sessions where user_id = $1 and token_hash <> $2`, [user.id, sha(token)]);
}

export async function checkLogin(db: PGlite, phoneInput: string, password: string) {
  const wrong = new Problem("Wrong number or password.");
  const phone = phoneNumber(phoneInput);
  const res = await db.query<{ id: number; password_hash: string; active: boolean; locked: boolean }>(
    `select u.id, u.password_hash, u.active and t.active as active, coalesce(u.locked_until > now(), false) as locked
     from users u join tenants t on t.id = u.tenant_id where u.phone = $1`,
    [phone],
  );
  const user = res.rows[0];
  if (!user) {
    hashPassword(password); // same work whether or not the number exists
    throw wrong;
  }
  if (user.locked) throw new Problem("Too many wrong tries. Try again in 15 minutes.");
  if (!passwordMatches(password, user.password_hash) || !user.active) {
    await db.query(
      `update users set
         locked_until = case when failed_logins + 1 >= $2 then now() + interval '15 minutes' end,
         failed_logins = case when failed_logins + 1 >= $2 then 0 else failed_logins + 1 end
       where id = $1`,
      [user.id, MAX_TRIES],
    );
    throw wrong;
  }
  await db.query(`update users set failed_logins = 0, locked_until = null where id = $1`, [user.id]);
  return user.id;
}

export async function createSession(db: PGlite, userId: number) {
  const token = randomBytes(32).toString("base64url");
  await db.query(
    `insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`,
    [sha(token), userId, SESSION_DAYS],
  );
  return token;
}

export async function userFromToken(db: PGlite, token: string) {
  const res = await db.query<User>(
    `select u.id, u.tenant_id, u.name, u.role, t.name as shop, t.slug
     from sessions s join users u on u.id = s.user_id join tenants t on t.id = u.tenant_id
     where s.token_hash = $1 and s.expires_at > now() and u.active and t.active`,
    [sha(token)],
  );
  return res.rows[0] ?? null;
}

export const endSession = (db: PGlite, token: string) =>
  db.query(`delete from sessions where token_hash = $1`, [sha(token)]);
