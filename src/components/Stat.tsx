import Link from "next/link";
import { Icon, type IconName } from "./Icon";

export function Stat({ icon, tone, label, value, note, href }: { icon: IconName; tone: string; label: string; value: string; note?: React.ReactNode; href?: string }) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone}`}><Icon name={icon} className="size-[18px]" /></span>
      </span>
      <span className="mt-1 block text-2xl font-bold tracking-tight tabular-nums"><bdi dir="ltr">{value}</bdi></span>
      <span className="mt-0.5 block min-h-5 text-sm text-slate-500">{note}</span>
    </>
  );
  const look = "card block p-4 md:p-5";
  return href ? <Link href={href} className={`${look} transition hover:border-(--brand)/50 hover:shadow-md`}>{body}</Link> : <div className={look}>{body}</div>;
}

export function Empty({ icon, text, children }: { icon: IconName; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Icon name={icon} className="size-7" /></span>
      <p className="max-w-xs text-slate-500">{text}</p>
      {children}
    </div>
  );
}
