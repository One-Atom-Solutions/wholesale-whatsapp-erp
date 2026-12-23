"use client";

import { useActionState, useState } from "react";
import type { Product } from "@/lib/products";
import { rs } from "@/lib/format";
import { saveBill } from "../actions";

const field = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base outline-(--brand)";

export function BillForm({ products, customers, customer, requestId }: {
  products: Product[];
  customers: string[];
  customer: string;
  requestId: string;
}) {
  const [state, action, pending] = useActionState(saveBill, {});
  const [search, setSearch] = useState("");
  const [qty, setQty] = useState<Record<number, string>>({});
  const [name, setName] = useState(customer);
  const [paid, setPaid] = useState("");

  const chosen = products.filter((p) => qty[p.id] !== undefined);
  const matches = products.filter((p) => qty[p.id] === undefined && p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const total = chosen.reduce((sum, p) => sum + p.price * (Number(qty[p.id]) || 0), 0);
  const udhaar = paid === "" ? 0 : Math.max(total - (Number(paid) || 0), 0);
  const lines = chosen.map((p) => ({ productId: p.id, qty: Number(qty[p.id]) }));
  const remove = (id: number) =>
    setQty((q) => Object.fromEntries(Object.entries(q).filter(([key]) => Number(key) !== id)));

  // Controlled fields keep their values when saving fails.
  return (
    <div className="space-y-3">
      <section className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cheez dhoondein aur dabayein" aria-label="Cheez dhoondein" className={field} />
        <ul className="mt-2 max-h-56 divide-y divide-slate-100 overflow-y-auto">
          {matches.map((p) => (
            <li key={p.id}>
              <button type="button" disabled={p.stock === 0} onClick={() => { setQty((q) => ({ ...q, [p.id]: "1" })); setSearch(""); }} className="flex min-h-11 w-full items-center justify-between gap-3 px-1 text-left disabled:opacity-40">
                <span>{p.name}<span className="ml-2 text-xs text-slate-500">{p.stock === 0 ? "Khatam" : `${p.stock} mojood`}</span></span>
                <span className="shrink-0 tabular-nums">{rs(p.price)}</span>
              </button>
            </li>
          ))}
          {products.length === 0 && <li className="py-3 text-sm text-slate-500">Pehle Products mein cheezein add karein.</li>}
        </ul>
      </section>

      {chosen.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl bg-white px-3 ring-1 ring-slate-200">
          {chosen.map((p) => (
            <li key={p.id} className="flex items-center gap-2 py-2">
              <span className="min-w-0 flex-1">
                <span className="block break-words font-medium">{p.name}</span>
                <span className="text-sm text-slate-500">{rs(p.price)}</span>
              </span>
              <input value={qty[p.id]} onChange={(e) => setQty((q) => ({ ...q, [p.id]: e.target.value.replace(/\D/g, "") }))} inputMode="numeric" aria-label={`${p.name} tadaad`} className="min-h-11 w-20 rounded-lg border border-slate-300 text-center" />
              <span className="w-24 text-right tabular-nums">{rs(p.price * (Number(qty[p.id]) || 0))}</span>
              <button type="button" aria-label={`${p.name} hatayein`} onClick={() => remove(p.id)} className="size-11 text-xl text-slate-500">×</button>
            </li>
          ))}
        </ul>
      )}

      <form action={action} className="space-y-3 rounded-xl bg-white p-3 ring-1 ring-slate-200">
        <input type="hidden" name="requestId" value={requestId} />
        <input type="hidden" name="lines" value={JSON.stringify(lines)} />
        <label className="block text-sm text-slate-600">
          Customer ka naam (udhaar ke liye zaroori)
          <input name="customer" list="customers" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" className={field} />
          <datalist id="customers">{customers.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span><span className="tabular-nums">{rs(total)}</span>
        </div>
        <label className="block text-sm text-slate-600">
          Abhi kitne mile (khali chhorein to poore mile)
          <input name="paid" value={paid} onChange={(e) => setPaid(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder={String(total)} className={field} />
        </label>
        <button type="button" onClick={() => setPaid("0")} className="min-h-11 rounded-lg px-4 ring-1 ring-slate-300">Poora udhaar</button>
        {udhaar > 0 && <p className="font-medium text-amber-800">Udhaar: {rs(udhaar)}</p>}
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        <button disabled={pending || total === 0} className="min-h-12 w-full rounded-lg bg-(--brand) font-semibold text-white disabled:opacity-40">
          {pending ? "Ban raha hai..." : "Bill banayein"}
        </button>
      </form>
    </div>
  );
}
