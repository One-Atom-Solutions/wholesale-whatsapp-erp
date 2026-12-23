"use client";

import { useActionState } from "react";
import { payKhata } from "../bills/actions";

export function PayForm({ id, name }: { id: number; name: string }) {
  const [state, action, pending] = useActionState(payKhata, {});
  return (
    <form action={action} className="mt-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-2">
        <input name="amount" required inputMode="numeric" placeholder="Kitne mile" aria-label={`${name} se mili raqam`} className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-base" />
        <button disabled={pending} className="min-h-11 rounded-lg bg-(--brand) px-4 font-semibold text-white disabled:opacity-40">Jama karein</button>
      </div>
      {state.error && <p role="alert" className="mt-1 text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
