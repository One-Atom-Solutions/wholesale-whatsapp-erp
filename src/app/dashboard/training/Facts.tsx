"use client";

import { useActionState } from "react";
import { FormError, useSave } from "@/components/form";
import { Icon } from "@/components/Icon";
import { useT } from "@/components/Lang";
import { Modal } from "@/components/Modal";
import type { Fact } from "@/lib/learn";
import { keep, learnNow, remove } from "./actions";

function FactForm({ fact, close }: { fact?: Fact; close: () => void }) {
  const t = useT();
  const [state, action, pending] = useSave(keep, { after: close });
  return (
    <form action={action} className="space-y-4">
      {fact && <input type="hidden" name="id" value={fact.id} />}
      <label className="label"><span>{t("Question")}</span><input name="question" dir="auto" defaultValue={state.values?.question ?? fact?.question} placeholder={t("Do you deliver?")} required maxLength={200} className="field" /></label>
      <label className="label"><span>{t("Answer")}</span><textarea name="answer" dir="auto" defaultValue={state.values?.answer ?? fact?.answer} required maxLength={400} rows={4} className="field py-2.5" /></label>
      <FormError text={state.error} />
      <button disabled={pending} className="btn-primary w-full">{t("Save")}</button>
    </form>
  );
}

export function AddFact() {
  const t = useT();
  return <Modal title={t("Add an answer")} className="btn-primary" trigger={<><Icon name="plus" className="size-4" />{t("Add an answer")}</>}>{(close) => <FactForm close={close} />}</Modal>;
}

export function LearnNow() {
  const t = useT();
  const [state, action, pending] = useActionState(learnNow, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <button disabled={pending} className="btn"><Icon name="spark" className="size-4" />{pending ? t("Learning...") : t("Learn from new chats now")}</button>
      {state.ok && !pending && <p role="status" className="text-sm font-medium text-slate-600">{state.values?.note}</p>}
      {!pending && <FormError text={state.error} />}
    </form>
  );
}

export function FactRow({ fact: f }: { fact: Fact }) {
  const t = useT();
  const [approved, approve, approving] = useSave(keep);
  const [removed, take, taking] = useSave(remove);
  return (
    <li className="space-y-3 px-5 py-4">
      <div className="space-y-1" dir="auto">
        <p className="font-medium wrap-anywhere">{f.question}</p>
        <p className="text-slate-600 wrap-anywhere">{f.answer}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {f.status === "new" && (
          <form action={approve}>
            <input type="hidden" name="id" value={f.id} />
            <input type="hidden" name="question" value={f.question} />
            <input type="hidden" name="answer" value={f.answer} />
            <button disabled={approving || taking} className="btn-primary"><Icon name="check" className="size-4" />{t("OK, use it")}</button>
          </form>
        )}
        <Modal title={t("Edit")} trigger={<><Icon name="edit" className="size-4" />{t("Edit")}</>}>{(close) => <FactForm fact={f} close={close} />}</Modal>
        <form action={take}>
          <input type="hidden" name="id" value={f.id} />
          <button disabled={approving || taking} className="btn">{t("Remove")}</button>
        </form>
      </div>
      <FormError text={approved.error ?? removed.error} />
    </li>
  );
}
