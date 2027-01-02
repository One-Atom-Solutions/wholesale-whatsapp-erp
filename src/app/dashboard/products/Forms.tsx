"use client";

import { useState } from "react";
import { FormError, useSave } from "@/components/form";
import { Icon } from "@/components/Icon";
import { useT } from "@/components/Lang";
import { Modal } from "@/components/Modal";
import type { Product } from "@/lib/products";
import { changeStock, createProduct, editProduct } from "./actions";

function ProductForm({ product, close }: { product?: Product; close: () => void }) {
  const t = useT();
  const [state, action, pending] = useSave(product ? editProduct : createProduct, { after: close });
  const input = (name: string, label: string, value?: number | string) => (
    <label className="label">
      <span>{label}</span>
      <input name={name} defaultValue={state.values?.[name] ?? value} required={name === "name" || name === "price"} maxLength={80} inputMode={name === "name" ? "text" : "numeric"} className="field" />
    </label>
  );
  return (
    <form action={action} className="grid grid-cols-2 items-end gap-4">
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="col-span-2">{input("name", t("Name"), product?.name)}</div>
      {input("price", t("Sale price (Rs)"), product?.price)}
      {input("cost", t("Purchase price (Rs)"), product?.cost)}
      {!product && input("stock", t("Current stock"))}
      {input("low", t("Low stock warning at"), product?.low_stock_at)}
      <div className="col-span-2 space-y-3">
        <FormError text={state.error} />
        <button disabled={pending} className="btn-primary w-full">{pending ? t("Saving...") : t("Save")}</button>
      </div>
    </form>
  );
}

function StockForm({ product, close }: { product: Product; close: () => void }) {
  const t = useT();
  const [dir, setDir] = useState<"in" | "out">("in");
  const [qty, setQty] = useState("");
  const [state, action, pending] = useSave(changeStock, { after: close });
  const after = product.stock + (Number(qty) || 0) * (dir === "in" ? 1 : -1);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={product.id} />
      <input type="hidden" name="dir" value={dir} />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" aria-pressed={dir === "in"} onClick={() => setDir("in")} className="btn">{t("+ In")}</button>
        <button type="button" aria-pressed={dir === "out"} onClick={() => setDir("out")} className="btn">{t("− Out")}</button>
      </div>
      <label className="label">
        <span>{t("Quantity")}</span>
        <input name="qty" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, "").slice(0, 8))} required autoFocus inputMode="numeric" className="field text-lg font-semibold" />
      </label>
      <p className={`flex justify-between rounded-xl bg-slate-50 px-3.5 py-3 text-sm ${after < 0 ? "text-red-700" : "text-slate-600"}`}>{t("Stock after this")}<bdi dir="ltr" className="font-bold tabular-nums">{product.stock} → {after}</bdi></p>
      <FormError text={state.error} />
      <button disabled={pending} className="btn-primary w-full">{pending ? t("Saving...") : t("Save")}</button>
    </form>
  );
}

export function AddProduct() {
  const t = useT();
  return (
    <Modal title={t("New product")} className="btn-primary" trigger={<><Icon name="plus" className="size-4" />{t("New product")}</>}>
      {(close) => <ProductForm close={close} />}
    </Modal>
  );
}

export function ProductActions({ product, isOwner }: { product: Product; isOwner: boolean }) {
  const t = useT();
  return (
    <div className="flex justify-end gap-2">
      <Modal title={product.name} className="btn min-h-10!" trigger={t("Stock in / out")}>{(close) => <StockForm product={product} close={close} />}</Modal>
      {isOwner && <Modal title={t("Edit product")} label={`${t("Edit product")}: ${product.name}`} className="btn min-h-10! px-3!" trigger={<Icon name="edit" className="size-4" />}>{(close) => <ProductForm product={product} close={close} />}</Modal>}
    </div>
  );
}
