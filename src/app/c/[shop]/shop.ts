import "server-only";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";

export async function findShop(slug: string) {
  const db = await getDb();
  const res = await db.query<{ id: number; name: string; whatsapp: string | null; theme: string | null; logo: string | null }>(
    "select id, name, whatsapp, theme, logo from tenants where slug = $1 and active",
    [slug],
  );
  return res.rows[0] ?? null;
}

const cookieName = (tenant: number) => `chat_${tenant}`;

export const visitorToken = async (tenant: number) => (await cookies()).get(cookieName(tenant))?.value ?? null;

export async function rememberVisitor(tenant: number, token: string) {
  (await cookies()).set(cookieName(tenant), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 180 * 24 * 60 * 60,
  });
}
