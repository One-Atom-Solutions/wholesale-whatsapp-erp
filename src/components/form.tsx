"use client";

import { useActionState, useEffect, useRef } from "react";
import { useT } from "./Lang";
import { toast } from "./Toast";
import type { FormState } from "@/lib/form";
import type { Key } from "@/lib/i18n";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

export const FormError = ({ text }: { text?: string }) =>
  text ? <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{text}</p> : null;

// A server action that confirms with a toast and can close its dialog.
export function useSave(action: Action, { done = "Saved", after }: { done?: Key; after?: () => void } = {}) {
  const t = useT();
  return useActionState<FormState, FormData>(async (state, form) => {
    const next = await action(state, form);
    if (next.ok) {
      toast(t(done));
      after?.();
    }
    return next;
  }, {});
}

// One id per saved form, so a double tap or a retry never saves twice. It is renewed when the
// page is left: the browser's Back button can bring the same form back to life for a new entry.
export function useRequestId() {
  const id = useRef<string | null>(null);
  useEffect(() => () => { id.current = null; }, []);
  return (form: FormData) => {
    id.current ??= Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    form.set("requestId", id.current);
  };
}
