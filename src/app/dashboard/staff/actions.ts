"use server";

import { refresh } from "next/cache";
import { addStaff, setStaffActive } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { attempt, type FormState } from "@/lib/form";
import { requireUser } from "@/lib/session";

export async function createStaff(_: FormState, form: FormData) {
  const user = await requireUser();
  const state = await attempt(form, async () =>
    addStaff(await getDb(), user, {
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
      password: String(form.get("password") ?? ""),
    }),
  );
  if (!state.error) refresh();
  return state;
}

export async function toggleStaff(form: FormData) {
  const user = await requireUser();
  await setStaffActive(await getDb(), user, Number(form.get("id")), form.get("active") === "yes");
  refresh();
}
