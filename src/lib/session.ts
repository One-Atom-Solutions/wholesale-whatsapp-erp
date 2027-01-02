import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSession, endSession, SESSION_DAYS, userFromToken } from "./auth";
import { getDb } from "./db";

const COOKIE = "session";

export const currentUser = cache(async () => {
  await connection(); // sessions are checked per request, never at build time
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? userFromToken(await getDb(), token) : null;
});

export async function requireUser() {
  return (await currentUser()) ?? redirect("/login");
}

export async function signIn(userId: number) {
  (await cookies()).set(COOKIE, await createSession(await getDb(), userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export const sessionToken = async () => (await cookies()).get(COOKIE)?.value ?? "";

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await endSession(await getDb(), token);
  jar.delete(COOKIE);
}
