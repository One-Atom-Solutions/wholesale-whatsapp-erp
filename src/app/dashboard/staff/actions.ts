"use server";

import { refresh } from "next/cache";
import { addStaff, setStaffActive, setStaffPassword } from "@/lib/auth";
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
  if (state.ok) refresh();
  return state;
}

export async function toggleStaff(_: FormState, form: FormData) {
  const user = await requireUser();
  const state = await attempt(form, async () => setStaffActive(await getDb(), user, Number(form.get("id")), form.get("active") === "yes"));
  if (state.ok) refresh();
  return state;
}

export async function newStaffPassword(_: FormState, form: FormData) {
  const user = await requireUser();
  return attempt(form, async () => setStaffPassword(await getDb(), user, Number(form.get("id")), String(form.get("password") ?? "")));
}
