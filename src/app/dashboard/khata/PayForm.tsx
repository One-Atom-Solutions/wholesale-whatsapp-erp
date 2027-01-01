"use client";

import { useActionState } from "react";
import { useT } from "@/components/Lang";
import { payKhata } from "../bills/actions";

export function PayForm({ id, name }: { id: number; name: string }) {
  const [state, action, pending] = useActionState(payKhata, {});
  const t = useT();
  return (
    <form action={action} className="w-full">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-2">
        <input name="amount" required inputMode="numeric" placeholder={t("Amount paid")} aria-label={t("Amount received from {name}", { name })} className="field min-w-0 flex-1" />
        <button disabled={pending} className="btn-primary shrink-0">{t("Add payment")}</button>
      </div>
      {state.error && <p role="alert" className="mt-1 text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
