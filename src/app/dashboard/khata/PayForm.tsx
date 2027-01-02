"use client";

import { useState } from "react";
import { FormError, useSave } from "@/components/form";
import { useT } from "@/components/Lang";
import { Modal } from "@/components/Modal";
import { rs } from "@/lib/format";
import { payKhata } from "../bills/actions";

function Form({ id, name, balance, close }: { id: number; name: string; balance: number; close: () => void }) {
  const t = useT();
  const [amount, setAmount] = useState("");
  const [state, action, pending] = useSave(payKhata, { done: "Payment added", after: close });
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <p className="flex justify-between rounded-xl bg-amber-50 px-3.5 py-3 text-sm font-medium text-amber-900">{t("Total udhaar")}<bdi dir="ltr" className="font-bold tabular-nums">{rs(balance)}</bdi></p>
      <label className="label">
        <span>{t("Amount paid")} (Rs)</span>
        <input name="amount" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} required autoFocus inputMode="numeric" aria-label={t("Amount received from {name}", { name })} className="field text-lg font-semibold" />
      </label>
      <button type="button" onClick={() => setAmount(String(balance))} className="btn">{t("Full amount")}</button>
      <FormError text={state.error} />
      <button disabled={pending} className="btn-primary w-full">{pending ? t("Saving...") : t("Add payment")}</button>
    </form>
  );
}

export function PayForm(props: { id: number; name: string; balance: number }) {
  const t = useT();
  return (
    <Modal title={props.name} trigger={t("Add payment")} className="btn-primary min-h-10! shrink-0">
      {(close) => <Form {...props} close={close} />}
    </Modal>
  );
}
