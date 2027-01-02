"use client";

import { useActionState } from "react";
import { FormError } from "@/components/form";
import { useT } from "@/components/Lang";
import { connect } from "./actions";

export function ConnectForm() {
  const t = useT();
  const [state, action, pending] = useActionState(connect, {});
  return (
    <form action={action} className="mt-4 space-y-4">
      <label className="label">
        <span>{t("Phone number ID")}</span>
        <input name="phoneNumberId" dir="ltr" inputMode="numeric" required className="field" />
      </label>
      <label className="label">
        <span>{t("Access token")}</span>
        <input name="token" dir="ltr" type="password" autoComplete="off" required className="field" />
      </label>
      <FormError text={state.error} />
      <button disabled={pending} className="btn-primary w-full">
        {pending ? t("Please wait...") : t("Connect")}
      </button>
    </form>
  );
}
