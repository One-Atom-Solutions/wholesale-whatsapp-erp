import { Suspense } from "react";
import Link from "next/link";
import { listShops } from "@/lib/admin";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/lang";
import { limitsOf, planNames } from "@/lib/plans";
import { signOutAdmin } from "./actions";

async function Shops() {
  await requireAdmin();
  const t = await getT();
  const shops = await listShops(await getDb());
  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{t("Shops")} ({shops.length})</h1>
        <form action={signOutAdmin}><button className="min-h-11 px-2 text-sm text-slate-600">{t("Sign out")}</button></form>
      </header>
      <Link href="/admin/new" className="block min-h-11 rounded-lg bg-emerald-700 py-3 text-center font-semibold text-white">{t("+ New shop")}</Link>
      {shops.length === 0 && <p className="p-6 text-center text-slate-500">{t("No shops yet.")}</p>}
      <ul className="divide-y divide-slate-100 rounded-xl bg-white ring-1 ring-slate-200">
        {shops.map((s) => (
          <li key={s.id}>
            <Link href={`/admin/shops/${s.id}`} className="flex justify-between gap-3 px-4 py-3 hover:bg-slate-50">
              <span className="min-w-0">
                <span className="block truncate font-medium">{s.name}</span>
                <span className="text-sm text-slate-500">{s.owner} · <bdi dir="ltr">{s.phone}</bdi></span>
              </span>
              <span className="shrink-0 text-end text-sm">
                <span className="block font-medium">{t(planNames[s.plan])}</span>
                <bdi dir="ltr" className="tabular-nums text-slate-500">{s.ai_used} / {limitsOf(s.plan, s.custom_replies).replies}</bdi>
                {!s.active && <span className="block text-red-700">{t("Off")}</span>}
                {s.active && s.days_left === 0 && <span className="block text-amber-800">{t("Expired")}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Shops />
    </Suspense>
  );
}
