"use server";

import { refresh } from "next/cache";
import { getDb } from "@/lib/db";
import { attempt, type FormState } from "@/lib/form";
import { Problem } from "@/lib/i18n";
import { addProduct, moveStock, updateProduct, wholeNumber } from "@/lib/products";
import { requireUser } from "@/lib/session";

async function run(form: FormData, ownerOnly: boolean, work: (tenant: number) => Promise<void>) {
  const user = await requireUser();
  const state: FormState = await attempt(form, async () => {
    if (ownerOnly && user.role !== "owner") throw new Problem("Only the shop owner can do this.");
    await work(user.tenant_id);
  });
  if (!state.error) refresh();
  return state;
}

export async function createProduct(_: FormState, form: FormData) {
  return run(form, true, async (tenant) =>
    addProduct(await getDb(), tenant, {
      name: String(form.get("name") ?? ""),
      price: wholeNumber(form.get("price"), "Sale price"),
      cost: wholeNumber(form.get("cost") || 0, "Purchase price"),
      stock: wholeNumber(form.get("stock") || 0, "Stock"),
      low_stock_at: wholeNumber(form.get("low") || 0, "Low stock"),
    }),
  );
}

export async function changeStock(_: FormState, form: FormData) {
  return run(form, false, async (tenant) => {
    const qty = wholeNumber(form.get("qty"), "Quantity");
    await moveStock(await getDb(), tenant, Number(form.get("id")), form.get("dir") === "out" ? -qty : qty);
  });
}

export async function editProduct(_: FormState, form: FormData) {
  return run(form, true, async (tenant) =>
    updateProduct(await getDb(), tenant, Number(form.get("id")), {
      name: String(form.get("name") ?? ""),
      price: wholeNumber(form.get("price"), "Sale price"),
      cost: wholeNumber(form.get("cost") || 0, "Purchase price"),
      low_stock_at: wholeNumber(form.get("low") || 0, "Low stock"),
    }),
  );
}
