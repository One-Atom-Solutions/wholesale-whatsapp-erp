"use client";

import { FormError, useSave } from "@/components/form";
import { Avatar, Icon } from "@/components/Icon";
import { useT } from "@/components/Lang";
import { Modal } from "@/components/Modal";
import { createStaff, newStaffPassword, toggleStaff } from "./actions";

export type Member = { id: number; name: string; phone: string; active: boolean };

const Password = ({ label }: { label: string }) => (
  <label className="label"><span>{label}</span><input name="password" type="password" required minLength={8} autoComplete="new-password" className="field" /></label>
);

function Add({ close }: { close: () => void }) {
  const t = useT();
  const [state, action, pending] = useSave(createStaff, { after: close });
  return (
    <form action={action} className="space-y-4">
      <label className="label"><span>{t("Name")}</span><input name="name" defaultValue={state.values?.name} required maxLength={60} autoComplete="off" className="field" /></label>
      <label className="label"><span>{t("Mobile number")}</span><input name="phone" type="tel" defaultValue={state.values?.phone} required placeholder="03XXXXXXXXX" autoComplete="off" className="field" /></label>
      <Password label={t("Password (at least 8 characters)")} />
      <FormError text={state.error} />
      <button disabled={pending} className="btn-primary w-full">{pending ? t("Please wait...") : t("Add staff")}</button>
    </form>
  );
}

function Reset({ id, close }: { id: number; close: () => void }) {
  const t = useT();
  const [state, action, pending] = useSave(newStaffPassword, { done: "Password changed", after: close });
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm text-slate-600">{t("They are signed out everywhere and use the new password.")}</p>
      <Password label={t("New password (at least 8 characters)")} />
      <FormError text={state.error} />
      <button disabled={pending} className="btn-primary w-full">{t("Save")}</button>
    </form>
  );
}

export function AddStaff() {
  const t = useT();
  return <Modal title={t("New staff member")} className="btn-primary" trigger={<><Icon name="plus" className="size-4" />{t("Add staff")}</>}>{(close) => <Add close={close} />}</Modal>;
}

export function StaffRow({ member: s }: { member: Member }) {
  const t = useT();
  const [state, action, pending] = useSave(toggleStaff);
  return (
    <li className="space-y-2 px-4 py-3.5 md:px-5">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={s.name} />
        <span className="min-w-32 flex-1">
          <span className="flex items-center gap-2"><span className="truncate font-medium">{s.name}</span><span className={`badge ${s.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{s.active ? t("Active") : t("Off")}</span></span>
          <bdi dir="ltr" className="text-sm text-slate-500">{s.phone}</bdi>
        </span>
        <Modal title={s.name} className="btn min-h-10!" trigger={<><Icon name="lock" className="size-4" />{t("New password")}</>}>{(close) => <Reset id={s.id} close={close} />}</Modal>
        <form action={action}>
          <input type="hidden" name="id" value={s.id} />
          <input type="hidden" name="active" value={s.active ? "no" : "yes"} />
          <button disabled={pending} className="btn min-h-10!">{s.active ? t("Turn off") : t("Turn on")}</button>
        </form>
      </div>
      <FormError text={state.error} />
    </li>
  );
}
