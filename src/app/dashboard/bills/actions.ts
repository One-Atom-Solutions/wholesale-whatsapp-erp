"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createBill, receivePayment, returnItems, type Line } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { attachBill } from "@/lib/orders";
import { attempt, type FormState } from "@/lib/form";
import { Problem } from "@/lib/i18n";
import { wholeNumber } from "@/lib/products";
import { requireUser } from "@/lib/session";

export async function saveBill(_: FormState, form: FormData) {
  const user = await requireUser();
  let id = 0;
  const state = await attempt(form, async () => {
    const lines: unknown = JSON.parse(String(form.get("lines") ?? "[]"));
    if (!Array.isArray(lines) || lines.length > 200) throw new Problem("This bill is not valid.");
    const paid = String(form.get("paid") ?? "").trim();
    id = await createBill(await getDb(), user, {
      requestId: String(form.get("requestId") ?? "").slice(0, 60),
      customer: String(form.get("customer") ?? ""),
      lines: lines.map((l): Line => ({ productId: Number(l?.productId), qty: Number(l?.qty) })),
      paid: paid === "" ? null : wholeNumber(paid, "Amount received"),
    });
    const order = Number(form.get("orderId"));
    if (order) await attachBill(await getDb(), user.tenant_id, order, id);
  });
  if (!state.error) redirect(`/dashboard/bills/${id}`);
  return state;
}

export async function payKhata(_: FormState, form: FormData) {
  const user = await requireUser();
  const state = await attempt(form, async () =>
    receivePayment(await getDb(), user, Number(form.get("id")), wholeNumber(form.get("amount"), "Amount")),
  );
  if (!state.error) refresh();
  return state;
}

export async function giveBack(_: FormState, form: FormData) {
  const user = await requireUser();
  const state = await attempt(form, async () => {
    const lines =
      form.get("mode") === "cancel"
        ? ("all" as const)
        : [...form]
            .filter(([key, value]) => key.startsWith("item-") && String(value).trim() !== "")
            .map(([key, value]) => ({ itemId: Number(key.slice(5)), qty: wholeNumber(value, "Quantity") }));
    await returnItems(await getDb(), user, {
      billId: Number(form.get("billId")),
      requestId: String(form.get("requestId") ?? "").slice(0, 60),
      lines,
    });
  });
  if (!state.error) refresh();
  return state;
}
