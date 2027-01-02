"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { FormError, useRequestId } from "@/components/form";
import { Icon } from "@/components/Icon";
import { useT } from "@/components/Lang";
import { Empty } from "@/components/Stat";
import type { Product } from "@/lib/products";
import { rs } from "@/lib/format";
import { saveBill } from "../actions";

const digits = (value: string) => value.replace(/\D/g, "").slice(0, 9);
const step = "grid size-9 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30";

export function BillForm({ products, customers, customer, initial, missing, orderId }: {
  products: Product[];
  customers: string[];
  customer: string;
  initial: Record<number, string>;
  missing: string[];
  orderId?: number;
}) {
  const [state, action, pending] = useActionState(saveBill, {});
  const stamp = useRequestId();
  const [search, setSearch] = useState("");
  const [qty, setQty] = useState<Record<number, string>>(initial);
  const [name, setName] = useState(customer);
  const [pay, setPay] = useState<"full" | "udhaar" | "part">("full");
  const [part, setPart] = useState("");
  const [suggest, setSuggest] = useState(false);
  const t = useT();

  // Leaving after saving empties the form: the Back button must not show a bill already made.
  const sent = useRef(false);
  useEffect(() => () => {
    if (!sent.current) return;
    sent.current = false;
    setQty({});
    setName("");
    setPay("full");
    setPart("");
  }, []);

  const chosen = products.filter((p) => qty[p.id] !== undefined);
  const matches = products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const count = (p: Product) => Number(qty[p.id]) || 0;
  const total = chosen.reduce((sum, p) => sum + p.price * count(p), 0);
  const paid = pay === "full" ? total : pay === "udhaar" ? 0 : Number(part) || 0;
  const udhaar = Math.max(total - paid, 0);
  const lines = chosen.map((p) => ({ productId: p.id, qty: count(p) }));
  const tooMany = chosen.some((p) => count(p) > p.stock);
  const problem = paid > total ? t("Amount received cannot be more than the total.") : udhaar > 0 && !name.trim() ? t("Enter the customer name for udhaar.") : "";
  const remove = (id: number) => setQty((q) => Object.fromEntries(Object.entries(q).filter(([key]) => Number(key) !== id)));
  const change = (p: Product, n: number) => (n < 1 ? remove(p.id) : setQty((q) => ({ ...q, [p.id]: String(n) })));
  const known = customers.filter((c) => c.toLowerCase().includes(name.trim().toLowerCase()) && c !== name).slice(0, 8);

  // Controlled fields keep their values when saving fails.
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_25rem]">
      <section className="card p-4">
        {products.length > 0 && (
          <div className="relative">
            <Icon name="search" className="pointer-events-none absolute start-3.5 top-3.5 size-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} type="search" placeholder={t("Tap an item to add it")} aria-label={t("Search items")} className="field ps-10!" />
          </div>
        )}
        <ul className="mt-4 grid grid-cols-2 gap-2.5 max-lg:max-h-[45dvh] max-lg:overflow-y-auto sm:grid-cols-3">
          {matches.map((p) => {
            const added = qty[p.id] !== undefined;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={p.stock === 0}
                  onClick={() => change(p, count(p) + 1)}
                  className={`flex h-full min-h-28 w-full flex-col rounded-xl border p-3.5 text-start text-sm transition disabled:bg-slate-50 disabled:opacity-60 ${added ? "border-(--brand) bg-(--brand)/5" : "border-slate-200 hover:border-(--brand)/60"}`}
                >
                  <span className="flex w-full items-start justify-between gap-2">
                    <span className="min-w-0 font-medium break-words">{p.name}</span>
                    {added && <span className="badge bg-(--brand) text-white">{count(p)}</span>}
                  </span>
                  <span className="mt-auto flex w-full flex-wrap items-end justify-between gap-x-2 pt-2">
                    <bdi dir="ltr" className="text-base font-bold tabular-nums">{rs(p.price)}</bdi>
                    <span className={`text-xs ${p.stock === 0 ? "font-semibold text-red-700" : "text-slate-500"}`}>{p.stock === 0 ? t("Out of stock") : t("{n} available", { n: p.stock })}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {products.length === 0 && <Empty icon="box" text={t("First add items in Products.")}><Link href="/dashboard/products" className="btn-primary">{t("Products")}</Link></Empty>}
        {products.length > 0 && matches.length === 0 && <Empty icon="search" text={t("No product found.")} />}
      </section>

      <form action={(form) => { stamp(form); sent.current = true; action(form); }} className="card lg:sticky lg:top-22">
        {orderId && <input type="hidden" name="orderId" value={orderId} />}
        <input type="hidden" name="lines" value={JSON.stringify(lines)} />
        <input type="hidden" name="paid" value={paid} />
        {missing.length > 0 && <p className="m-4 mb-0 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{t("Not added, check by hand: {items}", { items: missing.join(", ") })}</p>}
        {chosen.length === 0 ? (
          <Empty icon="order" text={t("Tap items to put them on the bill.")} />
        ) : (
          <ul className="divide-y divide-slate-100 overflow-y-auto px-4 lg:max-h-[34dvh]">
            {chosen.map((p) => (
              <li key={p.id} className="py-3">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium" title={p.name}>{p.name}</span>
                    <bdi dir="ltr" className="text-sm text-slate-500 tabular-nums">{rs(p.price * count(p))}</bdi>
                  </span>
                  <span dir="ltr" className="flex items-center rounded-xl border border-slate-300">
                    <button type="button" aria-label={t("Remove {name}", { name: p.name })} onClick={() => change(p, count(p) - 1)} className={step}><Icon name={count(p) > 1 ? "minus" : "close"} className="size-4" /></button>
                    <input value={qty[p.id]} onChange={(e) => setQty((q) => ({ ...q, [p.id]: digits(e.target.value) }))} inputMode="numeric" aria-label={t("{name} quantity", { name: p.name })} className="h-9 w-12 text-center text-sm font-semibold tabular-nums outline-none" />
                    <button type="button" aria-label={t("Add one {name}", { name: p.name })} disabled={count(p) >= p.stock} onClick={() => change(p, count(p) + 1)} className={step}><Icon name="plus" className="size-4" /></button>
                  </span>
                </div>
                {count(p) > p.stock && <p className="mt-1 text-sm font-medium text-red-700">{t("{name}: only {n} in stock.", { name: p.name, n: p.stock })}</p>}
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-4 border-t border-slate-200 p-4">
          <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSuggest(false)} onKeyDown={(e) => e.key === "Escape" && setSuggest(false)}>
            <label className="label">
              <span>{t("Customer name (needed for udhaar)")}</span>
              <input name="customer" value={name} maxLength={80} onFocus={() => setSuggest(true)} onChange={(e) => { setName(e.target.value); setSuggest(true); }} autoComplete="off" className="field" />
            </label>
            {suggest && known.length > 0 && (
              <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl bg-white py-1 shadow-lg ring-1 ring-slate-200">
                {known.map((c) => (
                  <li key={c}>
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setName(c); setSuggest(false); }} className="min-h-11 w-full px-4 text-start text-sm hover:bg-slate-100">{c}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([["full", "Paid in full"], ["udhaar", "Udhaar"], ["part", "Part paid"]] as const).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={pay === id} onClick={() => setPay(id)} className="btn px-1!">{t(label)}</button>
            ))}
          </div>
          {pay === "part" && (
            <label className="label">
              <span>{t("Amount received")} (Rs)</span>
              <input value={part} onChange={(e) => setPart(digits(e.target.value))} inputMode="numeric" className="field" />
            </label>
          )}
          <div className="space-y-1">
            <p className="flex items-baseline justify-between"><span className="font-medium text-slate-600">{t("Total")}</span><bdi dir="ltr" className="text-2xl font-bold tracking-tight tabular-nums">{rs(total)}</bdi></p>
            {udhaar > 0 && <p className="flex justify-between text-sm font-semibold text-amber-800"><span>{t("Udhaar")}</span><bdi dir="ltr" className="tabular-nums">{rs(udhaar)}</bdi></p>}
          </div>
          <FormError text={state.error ?? (total > 0 ? problem : "")} />
          <button disabled={pending || total === 0 || tooMany || !!problem} className="btn-primary min-h-12! w-full text-base!">{pending ? t("Creating...") : t("Create bill")}</button>
        </div>
      </form>
    </div>
  );
}
