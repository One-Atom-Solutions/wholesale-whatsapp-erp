"use client";

import { useActionState, useState } from "react";
import { useT } from "@/components/Lang";
import type { Product } from "@/lib/products";
import { rs } from "@/lib/format";
import { saveBill } from "../actions";

const field = "field";

export function BillForm({ products, customers, customer, requestId, initial, orderId }: {
  products: Product[];
  customers: string[];
  customer: string;
  requestId: string;
  initial: Record<number, string>;
  orderId?: number;
}) {
  const [state, action, pending] = useActionState(saveBill, {});
  const [search, setSearch] = useState("");
  const [qty, setQty] = useState<Record<number, string>>(initial);
  const [name, setName] = useState(customer);
  const [paid, setPaid] = useState("");
  const [suggest, setSuggest] = useState(false);
  const t = useT();

  const chosen = products.filter((p) => qty[p.id] !== undefined);
  const matches = products.filter((p) => qty[p.id] === undefined && p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const total = chosen.reduce((sum, p) => sum + p.price * (Number(qty[p.id]) || 0), 0);
  const udhaar = paid === "" ? 0 : Math.max(total - (Number(paid) || 0), 0);
  const lines = chosen.map((p) => ({ productId: p.id, qty: Number(qty[p.id]) }));
  const remove = (id: number) =>
    setQty((q) => Object.fromEntries(Object.entries(q).filter(([key]) => Number(key) !== id)));

  const known = customers.filter((c) => c.toLowerCase().includes(name.trim().toLowerCase()) && c !== name).slice(0, 8);

  // Controlled fields keep their values when saving fails.
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_24rem]">
      <section className="card p-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Tap an item to add it")} aria-label={t("Search items")} className={field} />
        <ul className="mt-3 grid max-h-[60dvh] grid-cols-2 gap-2 overflow-y-auto xl:grid-cols-3">
          {matches.map((p) => (
            <li key={p.id}>
              <button type="button" disabled={p.stock === 0} onClick={() => { setQty((q) => ({ ...q, [p.id]: "1" })); setSearch(""); }} className="flex h-full w-full flex-col items-start gap-1 rounded-lg border border-slate-200 p-3 text-start text-sm hover:border-(--brand) hover:bg-(--brand)/5 disabled:opacity-40">
                <span className="font-medium break-words">{p.name}</span>
                <span className="text-xs text-slate-500">{p.stock === 0 ? t("Out of stock") : t("{n} available", { n: p.stock })}</span>
                <span className="font-semibold tabular-nums">{rs(p.price)}</span>
              </button>
            </li>
          ))}
          {products.length === 0 && <li className="col-span-full py-3 text-sm text-slate-500">{t("First add items in Products.")}</li>}
        </ul>
      </section>

      <div className="space-y-3 lg:sticky lg:top-4">
      {chosen.length > 0 && (
        <ul className="card divide-y divide-slate-100 px-3">
          {chosen.map((p) => (
            <li key={p.id} className="flex items-center gap-2 py-2">
              <span className="min-w-0 flex-1">
                <span className="block break-words font-medium">{p.name}</span>
                <span className="text-sm text-slate-500">{rs(p.price)}</span>
              </span>
              <input value={qty[p.id]} onChange={(e) => setQty((q) => ({ ...q, [p.id]: e.target.value.replace(/\D/g, "") }))} inputMode="numeric" aria-label={t("{name} quantity", { name: p.name })} className="min-h-10 w-16 rounded-lg border border-slate-200 text-center text-sm" />
              <span className="w-24 text-end tabular-nums">{rs(p.price * (Number(qty[p.id]) || 0))}</span>
              <button type="button" aria-label={t("Remove {name}", { name: p.name })} onClick={() => remove(p.id)} className="size-11 text-xl text-slate-500">×</button>
            </li>
          ))}
        </ul>
      )}

      <form action={action} className="card space-y-3 p-3">
        <input type="hidden" name="requestId" value={requestId} />
        {orderId && <input type="hidden" name="orderId" value={orderId} />}
        <input type="hidden" name="lines" value={JSON.stringify(lines)} />
        <div
          className="relative"
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSuggest(false)}
          onKeyDown={(e) => e.key === "Escape" && setSuggest(false)}
        >
          <label className="block text-sm text-slate-600">
            {t("Customer name (needed for udhaar)")}
            <input name="customer" value={name} onFocus={() => setSuggest(true)} onChange={(e) => { setName(e.target.value); setSuggest(true); }} autoComplete="off" className={field} />
          </label>
          {suggest && known.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl bg-white py-1 shadow-lg ring-1 ring-slate-200">
              {known.map((c) => (
                <li key={c}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setName(c); setSuggest(false); }} className="min-h-11 w-full px-4 text-start hover:bg-slate-100">{c}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex justify-between text-lg font-bold">
          <span>{t("Total")}</span><span className="tabular-nums">{rs(total)}</span>
        </div>
        <label className="block text-sm text-slate-600">
          {t("Amount received now (leave empty if paid in full)")}
          <input name="paid" value={paid} onChange={(e) => setPaid(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder={String(total)} className={field} />
        </label>
        <button type="button" onClick={() => setPaid("0")} className="btn">{t("All on udhaar")}</button>
        {udhaar > 0 && <p className="font-medium text-amber-800">{t("Udhaar")}: {rs(udhaar)}</p>}
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        <button disabled={pending || total === 0} className="btn-primary min-h-12! w-full">
          {pending ? t("Creating...") : t("Create bill")}
        </button>
      </form>
      </div>
    </div>
  );
}
