// Official WhatsApp Cloud API, for shops that choose to pay Meta's per-message charges.
// Baileys (whatsapp/worker.mjs) stays the link-only option for everyone else.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { Problem } from "./i18n.ts";

// Access tokens are stored encrypted with APP_KEY from the server's environment.
const keyFrom = (secret: string | undefined) => {
  if (!secret || secret.length < 32) throw new Problem("The server is not ready for the official API. Add APP_KEY to .env.local.");
  return createHash("sha256").update(secret).digest();
};

export function seal(text: string, secret: string | undefined) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(secret), iv);
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
}

export function unseal(sealed: string, secret: string | undefined) {
  const [iv, tag, data] = sealed.split(".").map((part) => Buffer.from(part, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", keyFrom(secret), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

export type Account = { tenant_id: number; phone_number_id: string; token: string };

export const getAccount = async (db: PGlite, tenant: number) =>
  (await db.query<Account>(`select tenant_id, phone_number_id, token from wa_accounts where tenant_id = $1`, [tenant])).rows[0] ?? null;

export async function saveAccount(db: PGlite, tenant: number, input: { phoneNumberId: string; token: string }, appKey: string | undefined) {
  const phoneNumberId = input.phoneNumberId.trim();
  const token = input.token.trim();
  if (!/^\d{5,25}$/.test(phoneNumberId)) throw new Problem("Enter the phone number ID (digits only).");
  if (token.length < 20 || token.length > 1000) throw new Problem("Enter the access token.");
  const taken = await db.query(`select 1 from wa_accounts where phone_number_id = $1 and tenant_id <> $2`, [phoneNumberId, tenant]);
  if (taken.rows.length) throw new Problem("This number is connected to another shop.");
  await db.query(
    `insert into wa_accounts (tenant_id, phone_number_id, token) values ($1, $2, $3)
     on conflict (tenant_id) do update set phone_number_id = excluded.phone_number_id, token = excluded.token`,
    [tenant, phoneNumberId, seal(token, appKey)],
  );
}

export const removeAccount = (db: PGlite, tenant: number) => db.query(`delete from wa_accounts where tenant_id = $1`, [tenant]);

export function validSignature(body: string, header: string | null, appSecret: string | undefined) {
  if (!appSecret || !header) return false;
  const wanted = Buffer.from(`sha256=${createHmac("sha256", appSecret).update(body).digest("hex")}`);
  const given = Buffer.from(header);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

export type Event = { phoneNumberId: string; from: string; name: string; text: string; id: string; fromMe: boolean };
type Raw = { id?: string; from?: string; to?: string; type?: string; text?: { body?: string }; image?: { caption?: string }; document?: { filename?: string } };

function textOf(m: Raw) {
  if (m.type === "text") return m.text?.body ?? "";
  if (m.type === "image") return `📷 Photo ${m.image?.caption ?? ""}`.trim();
  if (m.type === "audio") return "🎤 Voice message";
  if (m.type === "document") return `📄 ${m.document?.filename ?? "File"}`;
  if (m.type === "video") return "🎥 Video";
  return "";
}

// "messages" are from customers; "message_echoes" are replies typed in the WhatsApp Business app (coexistence).
export function readWebhook(payload: unknown) {
  const events: Event[] = [];
  /* eslint-disable @typescript-eslint/no-explicit-any -- Meta's webhook JSON, every field checked below */
  const list = (value: any): any[] => (Array.isArray(value) ? value : []);
  for (const entry of list((payload as any)?.entry)) {
    for (const change of list(entry?.changes)) {
      const value = change?.value;
      const phoneNumberId = String(value?.metadata?.phone_number_id ?? "");
      if (!phoneNumberId) continue;
      const names = new Map<string, string>(list(value.contacts).map((c: any) => [String(c.wa_id), String(c.profile?.name ?? "")]));
      const add = (m: Raw, who: string | undefined, fromMe: boolean) => {
        const text = textOf(m);
        const from = String(who ?? "").replace(/\D/g, "");
        if (text && from && m.id) events.push({ phoneNumberId, from, name: names.get(from) ?? "", text, id: m.id, fromMe });
      };
      for (const m of list(value.messages)) add(m, m.from, false);
      for (const m of list(value.message_echoes)) add(m, m.to, true);
    }
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
  return events;
}

export async function sendText(account: Account, to: string, body: string, appKey: string | undefined, fetcher: typeof fetch = fetch) {
  const version = process.env.META_GRAPH_VERSION ? `/${process.env.META_GRAPH_VERSION}` : "";
  const res = await fetcher(`https://graph.facebook.com${version}/${account.phone_number_id}/messages`, {
    method: "POST",
    signal: AbortSignal.timeout(20_000),
    headers: { authorization: `Bearer ${unseal(account.token, appKey)}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } }),
  });
  if (!res.ok) throw new Error(`Meta replied ${res.status}`);
  return String((await res.json())?.messages?.[0]?.id ?? "");
}

// Sends a portal reply to WhatsApp when the shop uses the official API and the customer last
// wrote on WhatsApp within Meta's 24-hour reply window. Returns false when it does not apply.
export async function deliver(db: PGlite, tenant: number, conversation: number, body: string, appKey: string | undefined, fetcher: typeof fetch = fetch) {
  const account = await getAccount(db, tenant);
  if (!account) return false;
  const last = (await db.query<{ channel: string; phone: string | null; open: boolean }>(
    `select m.channel, k.phone, m.created_at > now() - interval '24 hours' as open
     from messages m join conversations c on c.id = m.conversation_id left join contacts k on k.id = c.contact_id
     where c.id = $1 and c.tenant_id = $2 and m.sender = 'customer' order by m.id desc limit 1`,
    [conversation, tenant],
  )).rows[0];
  if (!last || last.channel !== "whatsapp" || !last.phone) return false;
  if (!last.open) throw new Problem("Saved in the portal only: WhatsApp allows replies for 24 hours after the customer's last message.");
  try {
    await sendText(account, last.phone.replace(/^0/, "92"), body, appKey, fetcher);
  } catch (e) {
    console.error(e);
    throw new Problem("Saved in the portal, but WhatsApp did not accept it.");
  }
  return true;
}
