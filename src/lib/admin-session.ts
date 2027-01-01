import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ADMIN_HOURS, adminLogout, isAdmin } from "./admin";
import { getDb } from "./db";

const COOKIE = "admin";

// Every admin page and action calls this first.
export async function requireAdmin() {
  await connection();
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !(await isAdmin(await getDb(), token))) redirect("/admin/login");
}

export async function startAdminSession(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: ADMIN_HOURS * 60 * 60,
  });
}

export async function endAdminSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await adminLogout(await getDb(), token);
  jar.delete({ name: COOKIE, path: "/admin" });
}
