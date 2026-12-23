import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { toLang, translate, type Key, type Params } from "./i18n";

export const LANG_COOKIE = "lang";

export const currentLang = cache(async () => toLang((await cookies()).get(LANG_COOKIE)?.value));

export async function getT() {
  const lang = await currentLang();
  return (key: Key, params?: Params) => translate(lang, key, params);
}
