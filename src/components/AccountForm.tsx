"use client";

import { useActionState } from "react";
import { FormError } from "@/components/form";
import { useT } from "@/components/Lang";
import type { FormState } from "@/lib/form";

type Field = { name: string; label: string; type?: string; hint?: string; autoComplete?: string };

export function AccountForm({ action, fields, button }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: Field[];
  button: string;
}) {
  const [state, submit, pending] = useActionState(action, {});
  const t = useT();
  return (
    <form action={submit} className="space-y-4">
      {fields.map((f) => (
        <label key={f.name} className="label">
          <span>{f.label}</span>
          <input name={f.name} type={f.type ?? "text"} required autoComplete={f.autoComplete ?? "off"} defaultValue={state.values?.[f.name]} placeholder={f.hint} className="field" />
        </label>
      ))}
      <FormError text={state.error} />
      <button disabled={pending} className="btn-primary min-h-12 w-full">{pending ? t("Please wait...") : button}</button>
    </form>
  );
}
