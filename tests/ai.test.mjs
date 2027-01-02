import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/lib/schema.ts";
import { aiConfig, answer, langOf, leftWaiting } from "../src/lib/ai.ts";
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

  // waiting for a person: the AI still helps, and says a fixed line only once
  const ask = reply({ tool_calls: [{ function: { name: "ask_staff", arguments: "{}" } }] }).fetcher;
  const say = async (text, fetcher) => { await sendFromVisitor(db, 1, token, text); return answer(db, 1, id, config, fetcher); };
  assert.equal(await say("register ka rate?", reply({ content: "Rs 180" }).fetcher), "Rs 180");
  assert.match(await say("malik se baat karwa dein", ask), /free hote hi/);
  assert.equal(await say("malik kahan hai", ask), undefined);
  assert.equal((await inbox(db, 1))[0].needs_staff, true);

  // silent while staff are talking, until they leave the customer waiting
  const quiet = reply({ content: "AI is back" });
  await staffReply(db, 1, id, "ji");
  assert.equal((await inbox(db, 1))[0].needs_staff, false);
  assert.equal(await say("shukriya", quiet.fetcher), undefined);
  assert.equal(quiet.seen.length, 0);
  assert.equal(await leftWaiting(db, id), false);
  await db.exec("update messages set created_at = created_at - interval '6 minutes'");
  assert.equal(await leftWaiting(db, id), true);
  assert.equal(await leftWaiting(db, id), false); // one try per message
  assert.equal(await answer(db, 1, id, config, quiet.fetcher), "AI is back");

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

  // a broken API still gives the customer a word and flags the chat
  await sendFromVisitor(db, 1, token, "hello again");
  assert.match(await answer(db, 1, id, config, async () => new Response("no", { status: 500 })), /message/);
  assert.equal((await inbox(db, 1))[0].needs_staff, true);
});
