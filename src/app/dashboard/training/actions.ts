"use server";

import { refresh } from "next/cache";
import { aiConfig } from "@/lib/ai";
import { getDb } from "@/lib/db";
import { attempt, type FormState } from "@/lib/form";
import { Problem, translate } from "@/lib/i18n";
import { currentLang } from "@/lib/lang";
import { learn, removeFact, saveFact } from "@/lib/learn";
import { requireUser } from "@/lib/session";

export async function keep(_: FormState, form: FormData) {
  const user = await requireUser();
  const state = await attempt(form, async () =>
    saveFact(await getDb(), user, {
      id: Number(form.get("id")) || null,
      question: String(form.get("question") ?? ""),
      answer: String(form.get("answer") ?? ""),
    }),
  );
  if (state.ok) refresh();
  return state;
}

export async function remove(_: FormState, form: FormData) {
  const user = await requireUser();
  const state = await attempt(form, async () => removeFact(await getDb(), user, Number(form.get("id"))));
  if (state.ok) refresh();
  return state;
}

export async function learnNow(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  let found: number | null = null;
  const state = await attempt(form, async () => {
    if (user.role !== "owner") throw new Problem("Only the shop owner can do this.");
    const config = aiConfig(process.env);
    if (!config) throw new Problem("The AI is not switched on.");
    found = await learn(await getDb(), user.tenant_id, config, fetch, true);
    if (found === null) throw new Problem("Just checked. Try again in a little while.");
  });
  if (!state.ok) return state;
  refresh();
  return { ok: true, values: { note: translate(await currentLang(), "New suggestions: {n}", { n: found ?? 0 }) } };
}
