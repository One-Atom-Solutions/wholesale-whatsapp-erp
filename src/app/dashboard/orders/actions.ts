"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { moveOrder } from "@/lib/orders";
import { requireUser } from "@/lib/session";

export async function move(form: FormData) {
  const user = await requireUser();
  await moveOrder(await getDb(), user.tenant_id, Number(form.get("id")), String(form.get("to")));
  revalidatePath("/dashboard/orders");
  // the board calls this directly too, so no redirect here
}
