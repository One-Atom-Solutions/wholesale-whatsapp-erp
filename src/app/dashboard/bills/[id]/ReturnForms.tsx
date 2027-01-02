"use client";

import { FormError, useRequestId, useSave } from "@/components/form";
import { Icon } from "@/components/Icon";
import { useT } from "@/components/Lang";
import { Modal } from "@/components/Modal";
import type { BillItem } from "@/lib/billing";
import { giveBack } from "../actions";

type Props = { billId: number; close: () => void };

function Return({ billId, items, close }: Props & { items: BillItem[] }) {
  const t = useT();
  const [state, action, pending] = useSave(giveBack, { after: close });
  const stamp = useRequestId();
  return (
    <form action={(form) => { stamp(form); action(form); }} className="space-y-3">
      <input type="hidden" name="billId" value={billId} />
      {items.filter((i) => i.qty > i.returned).map((i) => (
        <label key={i.id} className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 font-medium">{i.name}<span className="block font-normal text-slate-500">{t("up to {n} can be returned", { n: i.qty - i.returned })}</span></span>
          <input name={`item-${i.id}`} defaultValue={state.values?.[`item-${i.id}`]} inputMode="numeric" placeholder="0" className="field w-24! shrink-0 text-center" />
        </label>
      ))}
      <FormError text={state.error} />
      <button disabled={pending} className="btn-primary w-full">{pending ? t("Saving...") : t("Save return")}</button>
    </form>
  );
}

function Cancel({ billId, close }: Props) {
  const t = useT();
  const [state, action, pending] = useSave(giveBack, { done: "Bill cancelled", after: close });
  const stamp = useRequestId();
  return (
    <form action={(form) => { stamp(form); action(form); }} className="space-y-4">
      <input type="hidden" name="billId" value={billId} />
      <input type="hidden" name="mode" value="cancel" />
      <p className="text-sm text-slate-600">{t("All goods go back into stock and the udhaar on this bill is removed. This cannot be undone.")}</p>
      <FormError text={state.error} />
      <button disabled={pending} className="btn-danger w-full">{t("Yes, cancel the bill")}</button>
    </form>
  );
}

export function ReturnForms({ billId, items }: { billId: number; items: BillItem[] }) {
  const t = useT();
  return (
    <section className="card space-y-2 p-5">
      <Modal title={t("Return goods")} className="btn w-full" trigger={<><Icon name="undo" className="size-4" />{t("Return goods")}</>}>
        {(close) => <Return billId={billId} items={items} close={close} />}
      </Modal>
      <Modal title={t("Cancel whole bill")} className="btn w-full text-red-700!" trigger={<><Icon name="close" className="size-4" />{t("Cancel whole bill")}</>}>
        {(close) => <Cancel billId={billId} close={close} />}
      </Modal>
    </section>
  );
}
