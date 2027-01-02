import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { aiConfig } from "@/lib/ai";
import { receiveWhatsApp } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { translate } from "@/lib/i18n";
import { learnDaily } from "@/lib/learn";

// Only the WhatsApp worker on our own server may call this.
function allowed(request: Request) {
  const secret = process.env.WA_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

export async function POST(request: Request) {
  if (!allowed(request)) return new Response("Unauthorized", { status: 401 });
  const body = await request.json().catch(() => null);
  const db = await getDb();
  const shop = await db.query<{ id: number }>("select id from tenants where slug = $1 and active and id not in (select tenant_id from wa_accounts)", [String(body?.shop ?? "")]);
  if (!shop.rows[0]) return new Response("Unknown shop", { status: 404 });
  const tenant = shop.rows[0].id;

  if (body.type === "connected") {
    const number = String(body.number ?? "").replace(/\D/g, "");
    await db.query("update tenants set whatsapp = $2 where id = $1", [tenant, number || null]);
    return Response.json({});
  }

  const { linkToken, lang = "en" } = await receiveWhatsApp(db, tenant, {
    waId: String(body.waId ?? ""),
    phone: body.phone ? String(body.phone) : null,
    name: String(body.name ?? ""),
    text: String(body.text ?? ""),
    id: String(body.id ?? ""),
    fromMe: body.fromMe === true,
  });
  after(() => learnDaily(db, tenant, aiConfig(process.env)));
  if (!linkToken) return Response.json({});
  const portal = process.env.PORTAL_URL || "http://localhost:3000";
  const link = `${portal}/c/${encodeURIComponent(String(body.shop))}/open?k=${linkToken}`;
  return Response.json({ reply: `${translate(lang, "Here is your chat link (works for 10 minutes):")}\n${link}` });
}
