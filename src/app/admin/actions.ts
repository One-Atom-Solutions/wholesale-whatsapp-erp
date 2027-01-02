"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { adminLogin, recordPayment, resetOwnerPassword, setShopActive } from "@/lib/admin";
import { endAdminSession, requireAdmin, startAdminSession } from "@/lib/admin-session";
import { registerShop } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { attempt, type FormState } from "@/lib/form";

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

export async function signInAdmin(_: FormState, form: FormData) {
  const state = await attempt(form, async () =>
    startAdminSession(await adminLogin(await getDb(), text(form, "password"), process.env.ADMIN_PASSWORD)),
  );
  if (!state.error) redirect("/admin");
  return state;
}

export async function signOutAdmin() {
  await endAdminSession();
  redirect("/admin/login");
}

export async function createShop(_: FormState, form: FormData) {
  await requireAdmin();
  const state = await attempt(form, async () => {
    await registerShop(await getDb(), {
      shop: text(form, "shop"),
      name: text(form, "name"),
      phone: text(form, "phone"),
      password: text(form, "password"),
    });
  });
  if (!state.error) redirect("/admin");
  return state;
}

export async function toggleShop(form: FormData) {
  await requireAdmin();
  await setShopActive(await getDb(), Number(form.get("id")), form.get("active") === "yes");
  refresh();
}

export async function savePayment(_: FormState, form: FormData) {
  await requireAdmin();
  const state = await attempt(form, async () =>
    recordPayment(await getDb(), Number(form.get("id")), {
      plan: text(form, "plan"),
      replies: Number(text(form, "replies")),
      amount: Number(text(form, "amount")),
      method: text(form, "method"),
      reference: text(form, "reference"),
      requestId: text(form, "requestId").slice(0, 60),
    }),
  );
  if (!state.error) refresh();
  return state;
}

export async function newOwnerPassword(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const state = await attempt(form, async () => resetOwnerPassword(await getDb(), Number(form.get("id")), text(form, "password")));
  return { ok: state.ok, error: state.error };
}
