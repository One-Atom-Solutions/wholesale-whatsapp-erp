"use client";

import { useActionState } from "react";
import { FormError } from "@/components/form";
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
      <FormError text={state.error} />
      <button disabled={pending} className="btn-primary min-h-12 w-full">{t("Open my chat")}</button>
    </form>
  );
}
