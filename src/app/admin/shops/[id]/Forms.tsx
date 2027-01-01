"use client";

import { useActionState, useState } from "react";
import { useT } from "@/components/Lang";
import { limitsOf, planNames, type PlanId } from "@/lib/plans";
import { newOwnerPassword, savePayment } from "../../actions";

const card = "space-y-3 rounded-xl bg-white p-4 ring-1 ring-slate-200";
const field = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base";
const primary = "min-h-11 w-full rounded-lg bg-emerald-700 font-semibold text-white disabled:opacity-40";
const chip = "min-h-11 rounded-lg px-3 text-sm ring-1 ring-slate-300 aria-pressed:bg-emerald-50 aria-pressed:font-semibold aria-pressed:ring-2 aria-pressed:ring-emerald-700";
const paid = ["starter", "growth", "pro", "custom"] as const;
const ways = ["JazzCash", "EasyPaisa", "Bank", "Cash"] as const;

export function PaymentForm({ id, requestId }: { id: number; requestId: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(savePayment, {});
  const [plan, setPlan] = useState<PlanId>("starter");
  const [replies, setReplies] = useState("20000");
  const [method, setMethod] = useState<(typeof ways)[number]>("JazzCash");
  const [amount, setAmount] = useState<string | null>(null); // null = the plan's price
  const [reference, setReference] = useState("");
  const limits = limitsOf(plan, Number(replies) || 0);

  return (
    <form action={action} className={card}>
      <h2 className="font-semibold">{t("Record a payment")}</h2>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="method" value={method} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {paid.map((p) => (
          <button key={p} type="button" aria-pressed={p === plan} onClick={() => { setPlan(p); setAmount(null); }} className={chip}>{t(planNames[p])}</button>
        ))}
      </div>
      {plan === "custom" && (
        <label className="block text-sm text-slate-600">
          {t("AI replies per month")}
          <input name="replies" value={replies} onChange={(e) => { setReplies(e.target.value.replace(/\D/g, "")); setAmount(null); }} inputMode="numeric" className={field} />
        </label>
      )}
      <p className="text-sm text-slate-600">
        {t("{replies} AI replies, {users} users, {branches} branches", { replies: limits.replies.toLocaleString("en-PK"), users: limits.users, branches: limits.branches })}
      </p>
      <label className="block text-sm text-slate-600">
        {t("Amount received")} (Rs)
        <input name="amount" value={amount ?? String(limits.price)} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={field} />
      </label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ways.map((m) => (
          <button key={m} type="button" aria-pressed={m === method} onClick={() => setMethod(m)} className={chip}>{t(m)}</button>
        ))}
      </div>
      <label className="block text-sm text-slate-600">
        {t("Transaction number (optional)")}
        <input name="reference" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={80} className={field} />
      </label>
      <p className="text-sm text-amber-800">{t("Saving starts a new 30-day period and resets the used replies.")}</p>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className={primary}>{pending ? t("Saving...") : t("Save payment")}</button>
    </form>
  );
}

export function PasswordForm({ id }: { id: number }) {
  const t = useT();
  const [state, action, pending] = useActionState(newOwnerPassword, {});
  return (
    <form action={action} className={card}>
      <h2 className="font-semibold">{t("New password for the owner")}</h2>
      <input type="hidden" name="id" value={id} />
      <input name="password" type="password" required minLength={8} autoComplete="new-password" aria-label={t("Password (at least 8 characters)")} placeholder={t("Password (at least 8 characters)")} className={field} />
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className={primary}>{pending ? t("Saving...") : t("Save")}</button>
    </form>
  );
}
