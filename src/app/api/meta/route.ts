import { learnDaily } from "@/lib/learn";
import { after } from "next/server";
import { aiConfig, answer } from "@/lib/ai";
import { receiveWhatsApp } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { translate } from "@/lib/i18n";
import { getAccount, readWebhook, sendText, validSignature } from "@/lib/meta";

// Meta calls GET once to verify the webhook address.
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const token = process.env.META_VERIFY_TOKEN;
  if (!token || query.get("hub.verify_token") !== token) return new Response("Forbidden", { status: 403 });
  return new Response(query.get("hub.challenge") ?? "");
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get("x-hub-signature-256"), process.env.META_APP_SECRET)) {
    return new Response("Unauthorized", { status: 401 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const db = await getDb();
  for (const event of readWebhook(payload)) {
    const shop = (await db.query<{ tenant_id: number; slug: string }>(
      `select a.tenant_id, t.slug from wa_accounts a join tenants t on t.id = a.tenant_id where a.phone_number_id = $1 and t.active`,
      [event.phoneNumberId],
    )).rows[0];
    if (!shop) continue;
    const saved = await receiveWhatsApp(db, shop.tenant_id, {
      waId: `${event.from}@s.whatsapp.net`,
      phone: event.from.replace(/^92/, "0"),
      name: event.name,
      text: event.text,
      id: event.id,
      fromMe: event.fromMe,
    });
    const { conversation, linkToken, lang = "en" } = saved;
    if (!conversation || event.fromMe) continue; // already seen, or our own message

    // Meta wants a fast 200, so replying happens after the response.
    after(async () => {
      try {
        const account = await getAccount(db, shop.tenant_id);
        if (!account) return;
        if (linkToken) {
          const portal = process.env.PORTAL_URL || "http://localhost:3000";
          const text = `${translate(lang, "Here is your chat link (works for 10 minutes):")}\n${portal}/c/${encodeURIComponent(shop.slug)}/open?k=${linkToken}`;
          await sendText(account, event.from, text, process.env.APP_KEY);
          return;
        }
        const config = aiConfig(process.env);
        void learnDaily(db, shop.tenant_id, config);
        const reply = config && (await answer(db, shop.tenant_id, conversation, config));
        if (reply) await sendText(account, event.from, reply, process.env.APP_KEY);
      } catch (e) {
        console.error("WhatsApp reply:", e instanceof Error ? e.message : e);
      }
    });
  }
  return new Response("OK");
}
