"use server";

import { redirect } from "next/navigation";
import { checkLogin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { attempt, type FormState } from "@/lib/form";
import { signIn, signOut } from "@/lib/session";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

export async function login(_: FormState, form: FormData) {
  const state = await attempt(form, async () =>
    signIn(await checkLogin(await getDb(), text(form, "phone"), text(form, "password"))),
  );
  if (!state.error) redirect("/dashboard");
  return state;
}

export async function logout() {
  await signOut();
  redirect("/login");
}
