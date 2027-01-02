import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/lib/schema.ts";
import { aiConfig, answer } from "../src/lib/ai.ts";
import { learn, listFacts, newFacts, removeFact, saveFact } from "../src/lib/learn.ts";
import { sendFromVisitor, staffReply, visitorChat } from "../src/lib/chat.ts";

const config = aiConfig({ AI_API_KEY: "k" });
const never = async () => assert.fail("the API must not be called");

test("daily learning waits for the owner's OK and stays inside the shop", async () => {
  const db = new PGlite();
  await db.exec(schema);
  await db.exec("insert into tenants (id, name, slug) values (1, 'One', 'one'), (2, 'Two', 'two')");
  const owner = { tenant_id: 1, role: "owner" };
  const token = await sendFromVisitor(db, 1, null, "delivery karte hain? mera number 0300-1234567");
  const chat = await visitorChat(db, 1, token);
  await staffReply(db, 1, chat.id, "ji, Lahore mein 2 din mein");

  const seen = [];
  const say = (facts) => async (_, init) => {
    seen.push(init.body);
    return new Response(JSON.stringify({ choices: [{ message: { tool_calls: [{ function: { name: "save_facts", arguments: JSON.stringify({ facts }) } }] } }] }));
  };
  const facts = [
    { question: "Delivery?", answer: "Lahore mein 2 din" },
    { question: "delivery?", answer: "again" },
    { question: "Account number?", answer: "12345678901234" },
    { question: "", answer: "x" },
  ];
  assert.equal(await learn(db, 1, config, say(facts)), 1);
  assert.match(seen[0], /Shop: ji, Lahore/);
  assert.doesNotMatch(seen[0], /1234567/);
  assert.equal(await learn(db, 1, config, never), null); // once a day
  assert.equal(await learn(db, 2, config, never), 0); // nothing from the other shop

  // not used until approved
  const ask = async () => {
    const calls = [];
    await db.exec("delete from messages where sender = 'staff'");
    await sendFromVisitor(db, 1, token, "delivery?");
    await answer(db, 1, chat.id, config, async (_, init) => { calls.push(init.body); return new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] })); });
    return calls[0];
  };
  assert.equal(await newFacts(db, 1), 1);
  assert.doesNotMatch(await ask(), /Lahore mein 2 din/);
  const [fact] = await listFacts(db, 1);
  await assert.rejects(saveFact(db, { tenant_id: 1, role: "staff" }, fact), /owner/);
  await assert.rejects(saveFact(db, { tenant_id: 2, role: "owner" }, fact), /save/);
  await saveFact(db, owner, { ...fact, answer: "Lahore mein 3 din" });
  assert.match(await ask(), /Lahore mein 3 din/);

  // a removed fact is not used and not suggested again
  await removeFact(db, owner, fact.id);
  assert.doesNotMatch(await ask(), /Lahore mein 3 din/);
  await staffReply(db, 1, chat.id, "delivery 2 din");
  await db.exec("update tenants set learned_at = null");
  assert.equal(await learn(db, 1, config, say(facts)), 0);
  assert.deepEqual(await listFacts(db, 1), []);

  // a failed run is tried again later without losing the chats
  await staffReply(db, 1, chat.id, "Sunday band");
  await db.exec("update tenants set learned_at = null");
  await assert.rejects(learn(db, 1, config, async () => new Response("no", { status: 500 })), /500/);
  await db.exec("update tenants set learned_at = null");
  assert.equal(await learn(db, 1, config, say([{ question: "Sunday?", answer: "Band" }])), 1);
});
