"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { aiConfig, answer, leftWaiting } from "@/lib/ai";
import { customerSaw, listMessages, redeemLink, sendFromVisitor, visitorChat } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { attempt, type FormState } from "@/lib/form";
import { Problem, problemText, translate } from "@/lib/i18n";
import { currentLang } from "@/lib/lang";
import { learnDaily } from "@/lib/learn";
import { findShop, rememberVisitor, visitorToken } from "./shop";

// Public actions: everything is scoped by the shop and this browser's own cookie.
// "seen" is set by an open, visible chat, so the shop gets its blue ticks.
export async function loadChat(slug: string, seen = false) {
  const shop = await findShop(slug);
  const token = shop && (await visitorToken(shop.id));
  if (!shop || !token) return { linked: false, messages: [] };
  const db = await getDb();
  const chat = await visitorChat(db, shop.id, token);
  if (!chat) return { linked: false, messages: [] };
  if (seen) {
    await customerSaw(db, chat.id);
    // An old message without an answer gets one when the customer has the chat open.
    const config = aiConfig(process.env);
    if (config && (await leftWaiting(db, chat.id))) {
      const lang = await currentLang();
      after(() => answer(db, shop.id, chat.id, config, fetch, lang).catch((e) => console.error("AI:", e.message)));
    }
  }
  return { linked: chat.linked, messages: await listMessages(db, shop.id, chat.id) };
}

export async function sendMessage(slug: string, text: string) {
  const shop = await findShop(slug);
  if (!shop) return { error: translate(await currentLang(), "Shop not found.") };
  try {
    const old = await visitorToken(shop.id);
    const token = await sendFromVisitor(await getDb(), shop.id, old, String(text));
    if (token !== old) await rememberVisitor(shop.id, token);
    const config = aiConfig(process.env);
    if (config) {
      const lang = await currentLang();
      const db = await getDb();
      const chat = await visitorChat(db, shop.id, token);
      // The customer does not wait for the AI; the chat picks the reply up on its next refresh.
      if (chat) after(() => answer(db, shop.id, chat.id, config, fetch, lang).catch((e) => console.error("AI:", e.message)));
      after(() => learnDaily(db, shop.id, config));
    }
    return {};
  } catch (e) {
    if (!(e instanceof Problem)) console.error(e);
    return { error: problemText(await currentLang(), e, "The message was not sent.") };
  }
}

export async function openChat(_: FormState, form: FormData): Promise<FormState> {
  const slug = String(form.get("shop") ?? "");
  const shop = await findShop(slug);
  if (!shop) return { error: translate(await currentLang(), "Shop not found.") };
  const state = await attempt(form, async () => {
    const token = await redeemLink(await getDb(), shop.id, String(form.get("k") ?? ""), await visitorToken(shop.id));
    await rememberVisitor(shop.id, token);
  });
  if (!state.error) redirect(`/c/${encodeURIComponent(slug)}`);
  return { error: state.error };
}
