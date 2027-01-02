"use server";

import { after } from "next/server";
import { aiConfig } from "@/lib/ai";
import { learnDaily } from "@/lib/learn";
import { inbox, listMessages, markRead, staffReply, unreadChats } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { Problem, problemText } from "@/lib/i18n";
import { deliver, getAccount } from "@/lib/meta";
import { chatOrder } from "@/lib/orders";
import { currentLang } from "@/lib/lang";
import { requireUser } from "@/lib/session";

export async function loadInbox(open: number | null) {
  const user = await requireUser();
  const db = await getDb();
  if (open) await markRead(db, user.tenant_id, open);
  return {
    chats: await inbox(db, user.tenant_id),
    order: open ? await chatOrder(db, user.tenant_id, open) : null,
    api: !!(await getAccount(db, user.tenant_id)), // replies reach WhatsApp itself
    messages: open ? await listMessages(db, user.tenant_id, open) : [],
  };
}

export async function countUnread() {
  const user = await requireUser();
  return unreadChats(await getDb(), user.tenant_id);
}

export async function reply(conversation: number, text: string) {
  const user = await requireUser();
  try {
    const db = await getDb();
    await staffReply(db, user.tenant_id, conversation, String(text));
    after(() => learnDaily(db, user.tenant_id, aiConfig(process.env)));
    try {
      await deliver(db, user.tenant_id, conversation, String(text).trim(), process.env.APP_KEY);
    } catch (e) {
      // The reply is already saved, so the box is cleared and the reason shown.
      return { warning: problemText(await currentLang(), e, "The message was not sent.") };
    }
    return {};
  } catch (e) {
    if (!(e instanceof Problem)) console.error(e);
    return { error: problemText(await currentLang(), e, "The message was not sent.") };
  }
}
