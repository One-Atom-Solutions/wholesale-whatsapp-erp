"use server";

import { inbox, listMessages, markRead, staffReply } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { problemText } from "@/lib/i18n";
import { currentLang } from "@/lib/lang";
import { requireUser } from "@/lib/session";

export async function loadInbox(open: number | null) {
  const user = await requireUser();
  const db = await getDb();
  if (open) await markRead(db, user.tenant_id, open);
  return {
    chats: await inbox(db, user.tenant_id),
    messages: open ? await listMessages(db, user.tenant_id, open) : [],
  };
}

export async function reply(conversation: number, text: string) {
  const user = await requireUser();
  try {
    await staffReply(await getDb(), user.tenant_id, conversation, String(text));
    return {};
  } catch (e) {
    console.error(e);
    return { error: problemText(await currentLang(), e, "The message was not sent.") };
  }
}
