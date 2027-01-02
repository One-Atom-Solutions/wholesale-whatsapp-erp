import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { Shop } from "@/lib/admin";
import { getT } from "@/lib/lang";

export async function AdminHead({ title, back, children }: { title: string; back?: string; children?: React.ReactNode }) {
  const t = await getT();
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        {back && <Link href={back} aria-label={t("Back")} className="grid size-11 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-200"><Icon name="prev" className="size-5 rtl:-scale-x-100" /></Link>}
        <h1 className="truncate text-xl font-semibold">{title}</h1>
      </div>
      {children}
    </header>
  );
}

export async function ShopBadge({ shop }: { shop: Shop }) {
  const t = await getT();
  if (!shop.active) return <span className="badge bg-red-50 text-red-700">{t("Off")}</span>;
  if (shop.days_left === 0) return <span className="badge bg-amber-50 text-amber-800">{t("Expired")}</span>;
  return <span className="badge bg-emerald-50 text-emerald-700">{t("Days left: {n}", { n: shop.days_left })}</span>;
}
