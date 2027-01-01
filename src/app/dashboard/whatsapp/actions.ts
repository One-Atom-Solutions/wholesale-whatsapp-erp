"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { problemText } from "@/lib/i18n";
import { currentLang } from "@/lib/lang";
import { removeAccount, saveAccount } from "@/lib/meta";
import { requireUser } from "@/lib/session";

async function owner() {
  const user = await requireUser();
  if (user.role !== "owner") redirect("/dashboard");
  return user;
}

export async function connect(_: { error?: string }, form: FormData) {
  const user = await owner();
  try {
    await saveAccount(await getDb(), user.tenant_id, { phoneNumberId: String(form.get("phoneNumberId")), token: String(form.get("token")) }, process.env.APP_KEY);
  } catch (e) {
    return { error: problemText(await currentLang(), e, "Could not save.") };
  }
  revalidatePath("/dashboard/whatsapp");
  return {};
}

export async function disconnect() {
  const user = await owner();
  await removeAccount(await getDb(), user.tenant_id);
  revalidatePath("/dashboard/whatsapp");
}
