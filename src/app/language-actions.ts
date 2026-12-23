"use server";

import { cookies } from "next/headers";
import { toLang } from "@/lib/i18n";
import { LANG_COOKIE } from "@/lib/lang";

export async function setLanguage(value: string) {
  (await cookies()).set(LANG_COOKIE, toLang(value), { sameSite: "lax", path: "/", maxAge: 365 * 24 * 60 * 60 });
}
