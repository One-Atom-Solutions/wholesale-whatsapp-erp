"use client";

import { useActionState } from "react";
import { useT } from "@/components/Lang";
import type { BillItem } from "@/lib/billing";
import { giveBack } from "../actions";

const box = "rounded-xl bg-white p-4 ring-1 ring-slate-200";
const Problem = ({ text }: { text?: string }) => (text ? <p role="alert" className="text-sm text-red-700">{text}</p> : null);

export function ReturnForms({ billId, requestId, items }: { billId: number; requestId: string; items: BillItem[] }) {
  const [ret, retAction, returning] = useActionState(giveBack, {});
  const [cancel, cancelAction, cancelling] = useActionState(giveBack, {});
  const t = useT();
  const hidden = (id: string) => (
    <>
      <input type="hidden" name="billId" value={billId} />
      <input type="hidden" name="requestId" value={id} />
    </>
  );
  return (
    <div className="space-y-3 print:hidden">
      <details className={box}>
        <summary className="cursor-pointer font-semibold">{t("Return goods")}</summary>
        <form action={retAction} className="mt-3 space-y-2">
          {hidden(`${requestId}-r`)}
          {items.filter((i) => i.qty > i.returned).map((i) => (
            <label key={i.id} className="flex items-center justify-between gap-3 text-sm">
              <span>{i.name}<span className="block text-slate-500">{t("up to {n} can be returned", { n: i.qty - i.returned })}</span></span>
              <input name={`item-${i.id}`} inputMode="numeric" placeholder="0" className="min-h-11 w-24 rounded-lg border border-slate-300 text-center text-base" />
            </label>
          ))}
          <Problem text={ret.error} />
          <button disabled={returning} className="min-h-11 w-full rounded-lg font-semibold ring-1 ring-slate-300 disabled:opacity-40">{t("Save return")}</button>
        </form>
      </details>
      <details className={box}>
        <summary className="cursor-pointer font-semibold text-red-700">{t("Cancel whole bill")}</summary>
        <form action={cancelAction} className="mt-3 space-y-2">
          {hidden(`${requestId}-c`)}
          <input type="hidden" name="mode" value="cancel" />
          <p className="text-sm text-slate-600">{t("All goods go back into stock and the udhaar on this bill is removed. This cannot be undone.")}</p>
          <Problem text={cancel.error} />
          <button disabled={cancelling} className="min-h-11 w-full rounded-lg bg-red-700 font-semibold text-white disabled:opacity-40">{t("Yes, cancel the bill")}</button>
        </form>
      </details>
    </div>
  );
}
