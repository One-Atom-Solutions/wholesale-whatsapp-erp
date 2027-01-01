// The platform owner (super admin): sign-in, shops, payments.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { hashPassword } from "./auth.ts";
import { Problem } from "./i18n.ts";
import { limitsOf, PERIOD_DAYS, planIds, type PlanId } from "./plans.ts";

export const ADMIN_HOURS = 8;
export const methods = ["JazzCash", "EasyPaisa", "Bank", "Cash"] as const;
const sha = (value: string) => createHash("sha256").update(value).digest();

// The password lives only in the server's .env.local. Without one, admin is switched off.
export async function adminLogin(db: PGlite, given: string, wanted: string | undefined) {
  if (!wanted || wanted.length < 10) throw new Problem("Admin is not set up. Add ADMIN_PASSWORD (10 characters or more) to .env.local.");
  const lock = await db.query<{ locked: boolean }>(`select coalesce(locked_until > now(), false) as locked from admin_lock where id = 1`);
  if (lock.rows[0]?.locked) throw new Problem("Too many wrong tries. Try again in 15 minutes.");
  if (!timingSafeEqual(sha(given), sha(wanted))) {
    await db.query(
      `insert into admin_lock (id, failed) values (1, 1) on conflict (id) do update set
         locked_until = case when admin_lock.failed + 1 >= 5 then now() + interval '15 minutes' end,
         failed = case when admin_lock.failed + 1 >= 5 then 0 else admin_lock.failed + 1 end`,
    );
    throw new Problem("Wrong password.");
  }
  await db.query(`delete from admin_lock`);
  const token = randomBytes(32).toString("base64url");
  await db.query(`insert into admin_sessions (token_hash, expires_at) values ($1, now() + make_interval(hours => $2))`, [sha(token).toString("hex"), ADMIN_HOURS]);
  return token;
}

export async function isAdmin(db: PGlite, token: string) {
  const res = await db.query(`select 1 from admin_sessions where token_hash = $1 and expires_at > now()`, [sha(token).toString("hex")]);
  return res.rows.length > 0;
}

export const adminLogout = (db: PGlite, token: string) =>
  db.query(`delete from admin_sessions where token_hash = $1`, [sha(token).toString("hex")]);

export type Shop = {
  id: number; name: string; slug: string; active: boolean; plan: PlanId; custom_replies: number;
  ai_used: number; period_end: Date; days_left: number; users: number; owner: string; phone: string;
};

export async function listShops(db: PGlite, id: number | null = null) {
  const res = await db.query<Shop>(
    `select t.id, t.name, t.slug, t.active, t.plan, t.custom_replies, t.ai_used, t.period_end,
       greatest(0, ceil(extract(epoch from t.period_end - now()) / 86400))::int as days_left,
       (select count(*) from users u where u.tenant_id = t.id and u.active)::int as users,
       coalesce(o.name, '') as owner, coalesce(o.phone, '') as phone
     from tenants t left join users o on o.tenant_id = t.id and o.role = 'owner'
     where $1::int is null or t.id = $1 order by t.id desc`,
    [id],
  );
  return res.rows;
}

export async function setShopActive(db: PGlite, tenant: number, active: boolean) {
  await db.query(`update tenants set active = $2 where id = $1`, [tenant, active]);
  if (!active) await db.query(`delete from sessions where user_id in (select id from users where tenant_id = $1)`, [tenant]);
}

export type Payment = { id: number; amount: number; method: string; reference: string; plan: PlanId; replies: number; created_at: Date };

export const listPayments = async (db: PGlite, tenant: number) =>
  (await db.query<Payment>(`select id, amount, method, reference, plan, replies, created_at from payments where tenant_id = $1 order by id desc limit 50`, [tenant])).rows;

// Records money already received outside the app and starts a new 30-day period.
export async function recordPayment(
  db: PGlite,
  tenant: number,
  input: { plan: string; replies: number; amount: number; method: string; reference: string; requestId: string },
) {
  const plan = planIds.find((p) => p === input.plan && p !== "trial");
  if (!plan) throw new Problem("Choose a plan.");
  if (plan === "custom" && !(Number.isInteger(input.replies) && input.replies >= 1_000 && input.replies <= 1_000_000)) {
    throw new Problem("Custom AI replies must be between 1,000 and 1,000,000.");
  }
  if (!methods.some((m) => m === input.method)) throw new Problem("Choose how it was paid.");
  if (!Number.isInteger(input.amount) || input.amount <= 0 || input.amount > 10_000_000) throw new Problem("Enter an amount.");
  const custom = plan === "custom" ? input.replies : 0;

  await db.transaction(async (tx) => {
    const saved = await tx.query(
      `insert into payments (tenant_id, request_id, amount, method, reference, plan, replies)
       values ($1, $2, $3, $4, $5, $6, $7) on conflict (tenant_id, request_id) do nothing returning id`,
      [tenant, input.requestId, input.amount, input.method, input.reference.trim().slice(0, 80), plan, limitsOf(plan, custom).replies],
    );
    if (saved.rows.length === 0) return; // same form sent twice
    await tx.query(
      `update tenants set plan = $2, custom_replies = $3, ai_used = 0, period_end = now() + make_interval(days => $4) where id = $1`,
      [tenant, plan, custom, PERIOD_DAYS],
    );
  });
}

export async function resetOwnerPassword(db: PGlite, tenant: number, password: string) {
  if (password.length < 8 || password.length > 100) throw new Problem("Use a password of at least 8 characters.");
  const res = await db.query<{ id: number }>(
    `update users set password_hash = $2, failed_logins = 0, locked_until = null where tenant_id = $1 and role = 'owner' returning id`,
    [tenant, hashPassword(password)],
  );
  if (res.rows[0]) await db.query(`delete from sessions where user_id = $1`, [res.rows[0].id]);
}
