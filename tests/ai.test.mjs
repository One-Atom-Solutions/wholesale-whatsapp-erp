import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/lib/schema.ts";
import { aiConfig, answer, langOf } from "../src/lib/ai.ts";
import { inbox, listMessages, sendFromVisitor, staffReply, visitorChat } from "../src/lib/chat.ts";

const config = aiConfig({ SENSENOVA_API_KEY: "test-key" });
const reply = (message) => {
  const seen = [];
  const fetcher = async (url, init) => {
    seen.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ choices: [{ message }] }));
  };
  return { fetcher, seen };
};
const order = (items) => ({ tool_calls: [{ function: { name: "draft_order", arguments: JSON.stringify({ items }) } }] });

test("AI drafts with database prices and hands over to staff", async () => {
  assert.equal(aiConfig({}), null);
  assert.equal(aiConfig({ SENSENOVA_API_KEY: "k", AI: "off" }), null);

  const db = new PGlite();
  await db.exec(schema);
  await db.exec(`insert into tenants (id, name, slug) values (1, 'One', 'one');
    insert into products (tenant_id, name, price, stock) values (1, 'Register', 180, 100)`);
  const token = await sendFromVisitor(db, 1, null, "10 register, mera number 0300-1234567");
  const { id } = await visitorChat(db, 1, token);
  const last = async () => (await listMessages(db, 1, id)).at(-1);

  const good = reply(order([{ product: "register", qty: 10 }]));
  await answer(db, 1, id, config, good.fetcher);
  assert.match((await last()).body, /Total: Rs 1,800/);
  assert.equal((await inbox(db, 1))[0].needs_staff, false);
  assert.doesNotMatch(JSON.stringify(good.seen), /1234567/);

  await sendFromVisitor(db, 1, token, "aur 5 stapler");
  await answer(db, 1, id, config, reply(order([{ product: "Stapler", qty: 5 }])).fetcher);
  assert.match((await last()).body, /shop wale check kar ke batayenge: Stapler/);
  assert.equal((await inbox(db, 1))[0].needs_staff, true);

  // silent while a person is needed, and for a while after staff reply
  const quiet = reply({ content: "should not appear" });
  await sendFromVisitor(db, 1, token, "hello?");
  await answer(db, 1, id, config, quiet.fetcher);
  await staffReply(db, 1, id, "ji");
  assert.equal((await inbox(db, 1))[0].needs_staff, false);
  await sendFromVisitor(db, 1, token, "shukriya");
  await answer(db, 1, id, config, quiet.fetcher);
  assert.equal(quiet.seen.length, 0);

  // fixed replies follow the customer's words; the page language is only the last choice
  assert.equal(langOf("muje kitabe chahia", "en"), "roman");
  assert.equal(langOf("مجھے کتابیں چاہییں", "en"), "ur");
  assert.equal(langOf("Do you have books?", "roman"), "en");
  assert.equal(langOf("5 rim", "roman"), "roman");
  await db.exec("delete from messages");
  for (const [text, expected] of [["muje kitabe chahia", /Theek hai, shop/], ["مجھے کتابیں چاہییں", /ٹھیک ہے/], ["I need books please", /^Alright/]]) {
    await sendFromVisitor(db, 1, token, text);
    await answer(db, 1, id, config, reply({ tool_calls: [{ function: { name: "ask_staff", arguments: '{"language":"english"}' } }] }).fetcher);
    assert.match((await last()).body, expected);
    await db.exec("update conversations set needs_staff = false");
  }

  // a broken API leaves the chat flagged for staff
  await sendFromVisitor(db, 1, token, "hello again");
  await assert.rejects(answer(db, 1, id, config, async () => new Response("no", { status: 500 })), /500/);
  assert.equal((await inbox(db, 1))[0].needs_staff, true);
});
