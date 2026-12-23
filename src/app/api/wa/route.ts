import { timingSafeEqual } from "node:crypto";
import { receiveWhatsApp } from "@/lib/chat";
import { getDb } from "@/lib/db";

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
  const shop = await db.query<{ id: number }>("select id from tenants where slug = $1", [String(body?.shop ?? "")]);
  if (!shop.rows[0]) return new Response("Unknown shop", { status: 404 });
  const tenant = shop.rows[0].id;

  if (body.type === "connected") {
    const number = String(body.number ?? "").replace(/\D/g, "");
    await db.query("update tenants set whatsapp = $2 where id = $1", [tenant, number || null]);
    return Response.json({});
  }

  const { linkToken } = await receiveWhatsApp(db, tenant, {
    waId: String(body.waId ?? ""),
    phone: body.phone ? String(body.phone) : null,
    name: String(body.name ?? ""),
    text: String(body.text ?? ""),
    id: String(body.id ?? ""),
    fromMe: body.fromMe === true,
  });
  if (!linkToken) return Response.json({});
  const portal = process.env.PORTAL_URL || "http://localhost:3000";
  const link = `${portal}/c/${encodeURIComponent(String(body.shop))}/open?k=${linkToken}`;
  return Response.json({ reply: `Ye raha aap ki chat ka link (10 minute tak chalega):\n${link}` });
}
