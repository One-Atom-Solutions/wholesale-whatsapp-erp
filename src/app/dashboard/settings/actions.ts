"use server";

import { refresh } from "next/cache";
import { changePassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { attempt, type FormState } from "@/lib/form";
import { Problem } from "@/lib/i18n";
import { saveLogo, saveTheme } from "@/lib/look";
import { requireUser, sessionToken } from "@/lib/session";

export async function saveLook(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const state = await attempt(form, async () => {
    if (user.role !== "owner") throw new Problem("Only the shop owner can do this.");
    const db = await getDb();
    const [theme, logo] = [form.get("theme"), form.get("logo")];
    if (theme !== null) await saveTheme(db, user.tenant_id, String(theme));
    if (logo !== null) await saveLogo(db, user.tenant_id, String(logo) || null);
  });
  if (state.ok) refresh();
  return { ok: state.ok, error: state.error };
}

export async function newPassword(_: FormState, form: FormData) {
  const user = await requireUser();
  return attempt(form, async () =>
    changePassword(await getDb(), user, String(form.get("password-now") ?? ""), String(form.get("password") ?? ""), await sessionToken()),
  );
}
