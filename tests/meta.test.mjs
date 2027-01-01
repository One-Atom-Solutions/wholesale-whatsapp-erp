import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/lib/schema.ts";
import { aiConfig, answer } from "../src/lib/ai.ts";
import { receiveWhatsApp, sendFromVisitor, visitorChat } from "../src/lib/chat.ts";
import { deliver, getAccount, readWebhook, saveAccount, seal, unseal, validSignature } from "../src/lib/meta.ts";
import { listOrders, moveOrder } from "../src/lib/orders.ts";

const key = "k".repeat(40);

test("official API: signature, webhook, encrypted token and reply window", async () => {
  assert.equal(unseal(seal("token-123", key), key), "token-123");
  assert.throws(() => seal("x", "short"), /APP_KEY/);
  const signature = `sha256=${createHmac("sha256", "app-secret").update("{}").digest("hex")}`;
  assert.equal(validSignature("{}", signature, "app-secret"), true);
  assert.equal(validSignature("{ }", signature, "app-secret"), false);
  assert.equal(validSignature("{}", signature, undefined), false);

  const value = {
    metadata: { phone_number_id: "123456" },
    contacts: [{ wa_id: "923001234567", profile: { name: "Imran" } }],
    messages: [{ id: "a", from: "923001234567", type: "text", text: { body: "salam" } }],
    message_echoes: [{ id: "b", to: "923001234567", type: "text", text: { body: "ji" } }],
  };
  const events = readWebhook({ entry: [{ changes: [{ value }] }] });
  assert.deepEqual(events.map((e) => [e.text, e.fromMe, e.name]), [["salam", false, "Imran"], ["ji", true, "Imran"]]);
  assert.deepEqual(readWebhook(null), []);

  const db = new PGlite();
  await db.exec(schema);
  await db.exec("insert into tenants (id, name, slug) values (1, 'One', 'one'), (2, 'Two', 'two')");
  const account = { phoneNumberId: "123456", token: "t".repeat(30) };
  await saveAccount(db, 1, account, key);
  await assert.rejects(saveAccount(db, 2, account, key), /another shop/);
  assert.doesNotMatch((await getAccount(db, 1)).token, /tttt/);

  const msg = { waId: "923001234567@s.whatsapp.net", phone: "03001234567", name: "Imran", text: "salam", id: "a", fromMe: false };
  const { conversation } = await receiveWhatsApp(db, 1, msg);
  assert.equal((await receiveWhatsApp(db, 1, msg)).conversation, undefined); // redelivered
  const sent = [];
  const meta = async (url, init) => {
    sent.push([url, JSON.parse(init.body)]);
    return new Response(JSON.stringify({ messages: [{ id: "out" }] }));
  };
  assert.equal(await deliver(db, 1, conversation, "jee", key, meta), true);
  assert.equal(sent[0][1].to, "923001234567");
  assert.equal(await deliver(db, 2, conversation, "x", key, meta), false);
  await db.query("update messages set created_at = now() - interval '25 hours'");
  await assert.rejects(deliver(db, 1, conversation, "late", key, meta), /24 hours/);

  // portal chats never go to WhatsApp
  const visitor = await sendFromVisitor(db, 1, null, "hi");
  assert.equal(await deliver(db, 1, (await visitorChat(db, 1, visitor)).id, "x", key, meta), false);
});

test("an AI order draft lands on the board and moves along", async () => {
  const db = new PGlite();
  await db.exec(schema);
  await db.exec(`insert into tenants (id, name, slug) values (1, 'One', 'one');
    insert into products (tenant_id, name, price, stock) values (1, 'Register', 180, 100)`);
  const visitor = await sendFromVisitor(db, 1, null, "10 register");
  const chat = await visitorChat(db, 1, visitor);
  const ai = (qty) => async () => new Response(JSON.stringify({ choices: [{ message: { tool_calls: [{ function: { name: "draft_order", arguments: JSON.stringify({ items: [{ product: "Register", qty }] }) } }] } }] }));
  const config = aiConfig({ AI_API_KEY: "k" });
  assert.match(await answer(db, 1, chat.id, config, ai(10)), /1,800/);
  await sendFromVisitor(db, 1, visitor, "nahi, 20");
  await answer(db, 1, chat.id, config, ai(20));
  const orders = await listOrders(db, 1);
  assert.deepEqual([orders.length, orders[0].total, orders[0].status], [1, 3600, "new"]);
  await moveOrder(db, 1, orders[0].id, "confirmed");
  await assert.rejects(moveOrder(db, 2, orders[0].id, "packed"), /not found/);
  await assert.rejects(moveOrder(db, 1, orders[0].id, "whatever"), /not found/);
});
