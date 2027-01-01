"use client";

import { useActionState } from "react";
import { useT } from "@/components/Lang";
import { connect } from "./actions";

export function ConnectForm() {
  const t = useT();
  const [state, action, pending] = useActionState(connect, {});
  const input = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2";
  return (
    <form action={action} className="mt-3 space-y-3">
      <label className="block text-sm">
        {t("Phone number ID")}
        <input name="phoneNumberId" dir="ltr" inputMode="numeric" required className={input} />
      </label>
      <label className="block text-sm">
        {t("Access token")}
        <input name="token" dir="ltr" type="password" autoComplete="off" required className={input} />
      </label>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="min-h-11 w-full rounded-lg bg-(--brand) font-semibold text-white disabled:opacity-60">
        {pending ? t("Please wait...") : t("Connect")}
      </button>
    </form>
  );
}
