import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/lib/schema.ts";
import { adminLogin, isAdmin, listShops, recordPayment, resetOwnerPassword, setShopActive } from "../src/lib/admin.ts";
import { addStaff, checkLogin, createSession, registerShop, userFromToken } from "../src/lib/auth.ts";
import { aiConfig, answer } from "../src/lib/ai.ts";
import { listMessages, sendFromVisitor, visitorChat } from "../src/lib/chat.ts";
import { limitsOf } from "../src/lib/plans.ts";

test("custom plan matches the business document", () => {
  assert.deepEqual([10_000, 20_000, 30_000, 50_000].map((n) => limitsOf("custom", n).price), [14_000, 19_500, 25_000, 35_000]);
  assert.deepEqual([5_000, 10_000, 30_000].map((n) => limitsOf("custom", n).branches), [1, 2, 3]);
  assert.equal(limitsOf("custom", 45_000).users, 22);
});

test("super admin, payments, limits and switching a shop off", async () => {
  const db = new PGlite();
  await db.exec(schema);
  const secret = "only-for-this-test";
  await assert.rejects(adminLogin(db, "", undefined), /not set up/);
  await assert.rejects(adminLogin(db, "nope", secret), /Wrong/);
  assert.equal(await isAdmin(db, await adminLogin(db, secret, secret)), true);
  assert.equal(await isAdmin(db, "made-up"), false);
  for (let i = 0; i < 5; i++) await assert.rejects(adminLogin(db, "nope", secret), /Wrong/);
  await assert.rejects(adminLogin(db, secret, secret), /15 minutes/);

  const ownerId = await registerShop(db, { shop: "One", name: "Owner", phone: "03000000001", password: "first-password" });
  const session = await createSession(db, ownerId);
  const owner = await userFromToken(db, session);
  await addStaff(db, owner, { name: "A", phone: "03000000002", password: "first-password" });
  await assert.rejects(addStaff(db, owner, { name: "B", phone: "03000000003", password: "first-password" }), /allows 2 users/);

  // trial used up: one free fixed reply, no API call, staff flagged
  const tenant = owner.tenant_id;
  await db.query("update tenants set ai_used = 100 where id = $1", [tenant]);
  const visitor = await sendFromVisitor(db, tenant, null, "hello");
  const chat = await visitorChat(db, tenant, visitor);
  const neverCalled = async () => assert.fail("the API must not be called");
  await answer(db, tenant, chat.id, aiConfig({ AI_API_KEY: "k" }), neverCalled);
  assert.match((await listMessages(db, tenant, chat.id)).at(-1).body, /reply soon/);

  const pay = { plan: "growth", replies: 0, amount: 15_000, method: "JazzCash", reference: "T1", requestId: "r1" };
  await assert.rejects(recordPayment(db, tenant, { ...pay, plan: "trial" }), /plan/);
  await recordPayment(db, tenant, pay);
  await recordPayment(db, tenant, pay); // sent twice
  const [shop] = await listShops(db, tenant);
  assert.deepEqual([shop.plan, shop.ai_used, shop.days_left, shop.users], ["growth", 0, 30, 2]);
  assert.equal((await db.query("select count(*)::int as n from payments")).rows[0].n, 1);
  await addStaff(db, owner, { name: "B", phone: "03000000003", password: "first-password" });

  await resetOwnerPassword(db, tenant, "second-password");
  assert.equal(await userFromToken(db, session), null);
  assert.equal(await checkLogin(db, "03000000001", "second-password"), ownerId);

  const again = await createSession(db, ownerId);
  await setShopActive(db, tenant, false);
  assert.equal(await userFromToken(db, again), null);
  await assert.rejects(checkLogin(db, "03000000001", "second-password"), /Wrong/);
});
