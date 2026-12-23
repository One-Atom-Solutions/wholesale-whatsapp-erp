"use client";

import { useActionState } from "react";
import { useT } from "@/components/Lang";
import type { Product } from "@/lib/products";
import { changePrice, changeStock, createProduct } from "./actions";

const field = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base outline-(--brand)";
const primary = "min-h-11 rounded-lg bg-(--brand) px-4 font-semibold text-white disabled:opacity-40";
const quiet = "min-h-11 rounded-lg px-4 ring-1 ring-slate-300 disabled:opacity-40";

const Problem = ({ text }: { text?: string }) =>
  text ? <p role="alert" className="text-sm text-red-700">{text}</p> : null;

export function AddProduct() {
  const [state, action, pending] = useActionState(createProduct, {});
  const t = useT();
  const input = (name: string, label: string, numeric = true) => (
    <label className="block text-sm text-slate-600">
      {label}
      <input name={name} defaultValue={state.values?.[name]} required={name === "name" || name === "price"} inputMode={numeric ? "numeric" : "text"} className={field} />
    </label>
  );
  return (
    <details className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
      <summary className="cursor-pointer font-semibold text-(--brand)">{t("+ New product")}</summary>
      <form action={action} className="mt-3 grid grid-cols-2 gap-3">
        <div className="col-span-2">{input("name", t("Name"), false)}</div>
        {input("price", t("Sale price (Rs)"))}
        {input("cost", t("Purchase price (Rs)"))}
        {input("stock", t("Current stock"))}
        {input("low", t("Low stock warning at"))}
        <div className="col-span-2 space-y-2">
          <Problem text={state.error} />
          <button disabled={pending} className={`${primary} w-full`}>{pending ? t("Saving...") : t("Save")}</button>
        </div>
      </form>
    </details>
  );
}

export function ProductActions({ product, isOwner }: { product: Product; isOwner: boolean }) {
  const [stock, stockAction, moving] = useActionState(changeStock, {});
  const [price, priceAction, saving] = useActionState(changePrice, {});
  const t = useT();
  return (
    <div className="mt-3 space-y-2">
      <form action={stockAction} className="flex gap-2">
        <input type="hidden" name="id" value={product.id} />
        <input name="qty" required inputMode="numeric" placeholder={t("Quantity")} aria-label={t("{name} quantity", { name: product.name })} className={`${field} min-w-0 flex-1`} />
        <button name="dir" value="in" disabled={moving} className={primary}>{t("+ In")}</button>
        <button name="dir" value="out" disabled={moving} className={quiet}>{t("− Out")}</button>
      </form>
      <Problem text={stock.error} />
      {isOwner && <details>
        <summary className="cursor-pointer text-sm text-(--brand)">{t("Change price")}</summary>
        <form action={priceAction} className="mt-2 flex gap-2">
          <input type="hidden" name="id" value={product.id} />
          <input key={product.price} name="price" defaultValue={product.price} inputMode="numeric" aria-label={t("{name} new price", { name: product.name })} className={field} />
          <button disabled={saving} className={quiet}>{t("Save")}</button>
        </form>
        <Problem text={price.error} />
      </details>}
    </div>
  );
}
