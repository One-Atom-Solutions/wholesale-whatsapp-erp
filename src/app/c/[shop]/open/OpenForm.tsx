"use client";

import { useActionState } from "react";
import { useT } from "@/components/Lang";
import { openChat } from "../actions";

// A button (not an automatic visit) so link previews cannot use up the one-time link.
export function OpenForm({ shop, k }: { shop: string; k: string }) {
  const [state, action, pending] = useActionState(openChat, {});
  const t = useT();
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="shop" value={shop} />
      <input type="hidden" name="k" value={k} />
      {state.error && <p role="alert" className="text-red-700">{state.error}</p>}
      <button disabled={pending} className="min-h-12 w-full rounded-lg bg-emerald-700 font-semibold text-white disabled:opacity-40">{t("Open my chat")}</button>
    </form>
  );
}
