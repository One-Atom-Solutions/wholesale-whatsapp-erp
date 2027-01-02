import { Problem } from "./i18n.ts";
import { createHash, randomBytes } from "node:crypto";
import type { PGlite, Transaction } from "@electric-sql/pglite";
import type { Lang } from "./i18n.ts";

export type ChatMessage = { id: number; sender: "customer" | "ai" | "staff"; channel: "portal" | "whatsapp"; body: string; created_at: Date; seen: boolean };
export type Chat = { id: number; name: string; phone: string | null; last: string; last_at: Date; unread: number; whatsapp: boolean; needs_staff: boolean };
export type Incoming = { waId: string; phone: string | null; name: string; text: string; id: string; fromMe: boolean };

// The "Connect with WhatsApp" button pre-fills a request in the customer's language.
const requests: [string, Lang][] = [["my chat link", "en"], ["meri chat ka link", "roman"], ["میری چیٹ کا لنک", "ur"]];
const askedIn = (text: string) => requests.find(([phrase]) => text.toLowerCase().includes(phrase))?.[1];

const sha = (token: string) => createHash("sha256").update(token).digest("hex");
const newToken = () => randomBytes(24).toString("base64url");

function clean(text: string) {
  const body = text.trim();
  if (!body) throw new Problem("The message is empty.");
  if (body.length > 2000) throw new Problem("The message is too long.");
  return body;
}

async function addMessage(db: PGlite | Transaction, conversation: number, sender: ChatMessage["sender"], channel: ChatMessage["channel"], body: string, waId: string | null = null) {
  const res = await db.query(
    `insert into messages (conversation_id, sender, channel, body, wa_message_id) values ($1, $2, $3, $4, $5)
     on conflict (conversation_id, wa_message_id) do nothing returning id`,
    [conversation, sender, channel, body, waId],
  );
  if (res.rows.length === 0) return;
  const { id } = res.rows[0] as { id: number };
  await db.query(
    `update conversations set last_at = now(), shop_seen = case when $2 = 'staff' then $3 else shop_seen end, unread = case when $2 = 'customer' then unread + 1 else 0 end,
       needs_staff = needs_staff and $2 <> 'staff' where id = $1`,
    [conversation, sender, id],
  );
}

export async function visitorChat(db: PGlite, tenant: number, token: string) {
  const res = await db.query<{ id: number; linked: boolean }>(
    `select c.id, c.contact_id is not null as linked from visitors v
     join conversations c on c.id = v.conversation_id where v.token_hash = $1 and c.tenant_id = $2`,
    [sha(token), tenant],
  );
  return res.rows[0] ?? null;
}

export async function listMessages(db: PGlite, tenant: number, conversation: number) {
  const res = await db.query<ChatMessage>(
    `select * from (
       select m.id, m.sender, m.channel, m.body, m.created_at,
         m.id <= case when m.sender = 'customer' then c.shop_seen else c.customer_seen end as seen from messages m
       join conversations c on c.id = m.conversation_id
       where c.id = $1 and c.tenant_id = $2 order by m.id desc limit 200
     ) x order by id`,
    [conversation, tenant],
  );
  return res.rows;
}

// A portal visitor gets a conversation only once they actually write.
export async function sendFromVisitor(db: PGlite, tenant: number, token: string | null, text: string) {
  const body = clean(text);
  let chat = token ? await visitorChat(db, tenant, token) : null;
  if (!chat) {
    token = newToken();
    const res = await db.query<{ conversation_id: number }>(
      `with c as (insert into conversations (tenant_id) values ($1) returning id)
       insert into visitors (token_hash, conversation_id) select $2, id from c returning conversation_id`,
      [tenant, sha(token)],
    );
    chat = { id: res.rows[0].conversation_id, linked: false };
  }
  const recent = await db.query<{ n: number }>(
    `select count(*)::int as n from messages where conversation_id = $1 and sender = 'customer' and created_at > now() - interval '1 minute'`,
    [chat.id],
  );
  if (recent.rows[0].n >= 20) throw new Problem("Please wait a little, then send again.");
  await addMessage(db, chat.id, "customer", "portal", body);
  return token!;
}

export async function staffReply(db: PGlite, tenant: number, conversation: number, text: string) {
  const c = await db.query(`select id from conversations where id = $1 and tenant_id = $2`, [conversation, tenant]);
  if (!c.rows[0]) throw new Problem("Chat not found.");
  await addMessage(db, conversation, "staff", "portal", clean(text));
}

export async function inbox(db: PGlite, tenant: number) {
  const res = await db.query<Chat>(
    `select c.id, coalesce(k.name, 'Website visitor #' || c.id) as name, k.phone, c.last_at, c.unread, c.needs_staff,
       k.id is not null as whatsapp,
       coalesce((select body from messages m where m.conversation_id = c.id order by m.id desc limit 1), '') as last
     from conversations c left join contacts k on k.id = c.contact_id
     where c.tenant_id = $1 order by c.last_at desc limit 100`,
    [tenant],
  );
  return res.rows;
}

export const unreadChats = async (db: PGlite, tenant: number) =>
  (await db.query<{ n: number }>(`select count(*)::int as n from conversations where tenant_id = $1 and unread > 0`, [tenant])).rows[0].n;

const newest = `(select coalesce(max(m.id), 0) from messages m where m.conversation_id = conversations.id)`;

export const markRead = (db: PGlite, tenant: number, conversation: number) =>
  db.query(`update conversations set unread = 0, shop_seen = ${newest} where id = $1 and tenant_id = $2 and (unread > 0 or shop_seen < ${newest})`, [conversation, tenant]);

export const customerSaw = (db: PGlite, conversation: number) =>
  db.query(`update conversations set customer_seen = ${newest} where id = $1 and customer_seen < ${newest}`, [conversation]);

// A message seen by the WhatsApp worker. Returns a one-time token when the customer asked for their link.
export async function receiveWhatsApp(db: PGlite, tenant: number, m: Incoming): Promise<{ conversation?: number; linkToken?: string; lang?: Lang }> {
  const text = m.text.trim().slice(0, 2000);
  // Never store a sign-in link in chat history.
  if (!text || !m.waId || !m.id || text.includes("/open?k=")) return {};

  return db.transaction(async (tx) => {
    const found = await tx.query<{ id: number }>(
      `select id from contacts where tenant_id = $1 and (wa_id = $2 or phone = $3) order by id limit 1`,
      [tenant, m.waId, m.phone],
    );
    let contact = found.rows[0]?.id;
    // For our own outgoing messages the name belongs to the shop, not the customer.
    const name = (!m.fromMe && m.name.trim().slice(0, 60)) || m.phone || "WhatsApp customer";
    if (!contact) {
      const made = await tx.query<{ id: number }>(
        `insert into contacts (tenant_id, wa_id, phone, name) values ($1, $2, $3, $4) returning id`,
        [tenant, m.waId, m.phone, name],
      );
      contact = made.rows[0].id;
    } else if (m.phone) {
      await tx.query(`update contacts set phone = $2 where id = $1 and phone is null`, [contact, m.phone]);
    }
    await tx.query(`insert into conversations (tenant_id, contact_id) values ($1, $2) on conflict (contact_id) do nothing`, [tenant, contact]);
    const chat = await tx.query<{ id: number }>(`select id from conversations where contact_id = $1`, [contact]);
    const seen = await tx.query(`select 1 from messages where conversation_id = $1 and wa_message_id = $2`, [chat.rows[0].id, m.id]);
    if (seen.rows.length) return {};
    await addMessage(tx, chat.rows[0].id, m.fromMe ? "staff" : "customer", "whatsapp", text, m.id);

    const lang = askedIn(text);
    const conversation = chat.rows[0].id;
    if (m.fromMe || !lang) return { conversation };
    const recent = await tx.query<{ n: number }>(
      `select count(*)::int as n from link_tokens where contact_id = $1 and created_at > now() - interval '10 minutes'`,
      [contact],
    );
    if (recent.rows[0].n >= 3) return { conversation };
    const linkToken = newToken();
    await tx.query(`insert into link_tokens (token_hash, contact_id, expires_at) values ($1, $2, now() + interval '10 minutes')`, [sha(linkToken), contact]);
    return { conversation, linkToken, lang };
  });
}

// Turns a one-time link into a signed-in browser. Returns the new browser token.
export async function redeemLink(db: PGlite, tenant: number, linkToken: string, oldToken: string | null) {
  const old = oldToken ? await visitorChat(db, tenant, oldToken) : null;
  return db.transaction(async (tx) => {
    const used = await tx.query<{ contact_id: number }>(
      `update link_tokens t set used_at = now() from contacts k
       where t.token_hash = $1 and t.used_at is null and t.expires_at > now() and k.id = t.contact_id and k.tenant_id = $2
       returning t.contact_id`,
      [sha(linkToken), tenant],
    );
    if (!used.rows[0]) throw new Problem("This link has expired. Ask for a new one on WhatsApp.");
    const chat = await tx.query<{ id: number }>(`select id from conversations where contact_id = $1`, [used.rows[0].contact_id]);
    const target = chat.rows[0].id;
    // Keep what was typed in this browser before linking.
    if (old && !old.linked) {
      await tx.query(`update messages set conversation_id = $2 where conversation_id = $1`, [old.id, target]);
      await tx.query(`update visitors set conversation_id = $2 where conversation_id = $1`, [old.id, target]);
      // What the shop has not read stays unread in the joined chat.
      await tx.query(
        `update conversations c set unread = c.unread + o.unread, needs_staff = c.needs_staff or o.needs_staff, last_at = greatest(c.last_at, o.last_at),
           shop_seen = case when o.unread > 0 then least(c.shop_seen, o.shop_seen) else c.shop_seen end
         from conversations o where c.id = $2 and o.id = $1`,
        [old.id, target],
      );
      await tx.query(`delete from conversations where id = $1`, [old.id]);
    }
    const token = newToken();
    await tx.query(`insert into visitors (token_hash, conversation_id) values ($1, $2)`, [sha(token), target]);
    return token;
  });
}
