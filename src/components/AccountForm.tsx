"use client";

import { useActionState } from "react";
import { useT } from "@/components/Lang";
import type { FormState } from "@/lib/form";

type Field = { name: string; label: string; type?: string; hint?: string };

export function AccountForm({ action, fields, button }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: Field[];
  button: string;
}) {
  const [state, submit, pending] = useActionState(action, {});
  const t = useT();
  return (
    <form action={submit} className="space-y-3">
      {fields.map((f) => (
        <label key={f.name} className="block text-sm text-slate-600">
          {f.label}
          <input
            name={f.name}
            type={f.type ?? "text"}
            required
            defaultValue={state.values?.[f.name]}
            placeholder={f.hint}
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900"
          />
        </label>
      ))}
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="min-h-11 w-full rounded-lg bg-emerald-700 font-semibold text-white disabled:opacity-40">
        {pending ? t("Please wait...") : button}
      </button>
    </form>
  );
}
