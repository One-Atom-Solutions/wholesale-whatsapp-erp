"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { Problem, problemText } from "@/lib/i18n";
import { currentLang } from "@/lib/lang";
import { moveOrder } from "@/lib/orders";
import { requireUser } from "@/lib/session";

export async function move(form: FormData) {
  const user = await requireUser();
  try {
    await moveOrder(await getDb(), user.tenant_id, Number(form.get("id")), String(form.get("to")));
    return {};
  } catch (e) {
    if (!(e instanceof Problem)) console.error(e);
    return { error: problemText(await currentLang(), e, "Could not save.") };
  } finally {
    revalidatePath("/dashboard/orders");
  }
}
