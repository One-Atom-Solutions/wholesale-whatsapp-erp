import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/lib/schema.ts";
import { addStaff, changePassword, checkLogin, createSession, registerShop, setStaffActive, setStaffPassword, userFromToken } from "../src/lib/auth.ts";

test("signup, login, sessions, staff and lockout", async () => {
  const db = new PGlite();
  await db.exec(schema);
  await db.exec(schema); // safe to run on every start
  const password = randomUUID();

  const ownerId = await registerShop(db, { shop: "Test Shop", name: "Malik", phone: "0300-0000001", password });
  await assert.rejects(registerShop(db, { shop: "X", name: "Y", phone: "+92 300 0000001", password }), /already has/);
  assert.equal(await checkLogin(db, "03000000001", password), ownerId);

  const owner = await userFromToken(db, await createSession(db, ownerId));
  assert.equal(owner.role, "owner");
  assert.equal(await userFromToken(db, "made-up"), null);

  await addStaff(db, owner, { name: "Ali", phone: "03000000002", password });
  const staffId = await checkLogin(db, "03000000002", password);
  const token = await createSession(db, staffId);
  const staff = await userFromToken(db, token);
  await assert.rejects(addStaff(db, staff, { name: "Z", phone: "03000000003", password }), /shop owner/);

  const otherId = await registerShop(db, { shop: "Other", name: "O", phone: "03000000004", password });
  const other = await userFromToken(db, await createSession(db, otherId));
  await assert.rejects(setStaffActive(db, other, staffId, false), /not found/);

  const next = randomUUID();
  await assert.rejects(setStaffPassword(db, other, staffId, next), /not found/);
  await assert.rejects(setStaffPassword(db, staff, staffId, next), /shop owner/);
  await setStaffPassword(db, owner, staffId, next);
  assert.equal(await userFromToken(db, token), null); // old session ended
  const [here, away] = [await createSession(db, staffId), await createSession(db, staffId)];
  await assert.rejects(changePassword(db, staff, "wrong", password, here), /current password/);
  await changePassword(db, staff, next, password, here);
  assert.ok(await userFromToken(db, here));
  assert.equal(await userFromToken(db, away), null);

  await setStaffActive(db, owner, staffId, false);
  assert.equal(await userFromToken(db, token), null);
  await assert.rejects(checkLogin(db, "03000000002", password), /Wrong/);

  for (let i = 0; i < 5; i++) await assert.rejects(checkLogin(db, "03000000001", "wrong-password"), /Wrong/);
  await assert.rejects(checkLogin(db, "03000000001", password), /15 minutes/);
});
