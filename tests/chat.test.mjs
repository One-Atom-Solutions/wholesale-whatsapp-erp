import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/lib/schema.ts";
import { customerSaw, inbox, listMessages, markRead, receiveWhatsApp, redeemLink, sendFromVisitor, staffReply, visitorChat } from "../src/lib/chat.ts";

test("portal chat, WhatsApp copy and one-time link", async () => {
  const db = new PGlite();
  await db.exec(schema);
  await db.exec("insert into tenants (id, name, slug) values (1, 'One', 'one'), (2, 'Two', 'two')");

  const visitor = await sendFromVisitor(db, 1, null, "rate batayein");
  assert.equal((await inbox(db, 1)).length, 1);
  assert.equal(await visitorChat(db, 2, visitor), null); // other shop cannot see it

  const msg = { waId: "923000000001@s.whatsapp.net", phone: "03000000001", name: "Imran", text: "salam", id: "m1", fromMe: false };
  assert.equal((await receiveWhatsApp(db, 1, msg)).linkToken, undefined);
  await receiveWhatsApp(db, 1, msg); // redelivery
  await receiveWhatsApp(db, 1, { ...msg, id: "m2", fromMe: true, name: "Shop", text: "ji farmayein" });

  const { linkToken, lang } = await receiveWhatsApp(db, 1, { ...msg, id: "m3", text: "Assalam o alaikum, mujhe meri chat ka link bhej dein" });
  assert.equal(lang, "roman");
  assert.ok(linkToken);
  await assert.rejects(redeemLink(db, 2, linkToken, null), /expired/);
  const linked = await redeemLink(db, 1, linkToken, visitor);
  await assert.rejects(redeemLink(db, 1, linkToken, null), /expired/); // single use

  const chat = await visitorChat(db, 1, linked);
  assert.equal(chat.linked, true);
  assert.equal((await visitorChat(db, 1, visitor)).id, chat.id);
  const bodies = (await listMessages(db, 1, chat.id)).map((m) => m.body);
  assert.deepEqual(bodies, ["rate batayein", "salam", "ji farmayein", "Assalam o alaikum, mujhe meri chat ka link bhej dein"]);
  assert.equal((await inbox(db, 1)).length, 1);
  assert.equal((await inbox(db, 1))[0].name, "Imran");
  // ticks: what the shop had not read before linking is still unread, then each side sees the other's messages
  assert.ok((await inbox(db, 1))[0].unread >= 2);
  const seen = async () => (await listMessages(db, 1, chat.id)).map((m) => m.seen);
  assert.deepEqual(await seen(), [false, false, false, false]);
  await markRead(db, 2, chat.id); // another shop changes nothing
  assert.deepEqual(await seen(), [false, false, false, false]);
  await markRead(db, 1, chat.id);
  assert.deepEqual(await seen(), [true, true, false, true]);
  await customerSaw(db, chat.id);
  assert.deepEqual(await seen(), [true, true, true, true]);
  assert.deepEqual(await listMessages(db, 2, chat.id), []);
  await assert.rejects(staffReply(db, 2, chat.id, "x"), /not found/);
});
