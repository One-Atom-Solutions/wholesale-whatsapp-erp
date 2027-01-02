import { Suspense } from "react";
import Link from "next/link";
import { Avatar, Icon } from "@/components/Icon";
import { Empty, Stat } from "@/components/Stat";
import { listShops } from "@/lib/admin";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/lang";
import { limitsOf, planNames } from "@/lib/plans";
import { signOutAdmin } from "./actions";
import { AdminHead, ShopBadge } from "./parts";

async function Shops() {
  await requireAdmin();
  const t = await getT();
  const shops = await listShops(await getDb());
  const running = shops.filter((s) => s.active && s.days_left > 0);
  return (
    <>
      <AdminHead title={t("Shops")}>
        <div className="flex gap-2">
          <form action={signOutAdmin}><button className="btn">{t("Sign out")}</button></form>
          <Link href="/admin/new" className="btn-primary"><Icon name="plus" className="size-4" />{t("New shop")}</Link>
        </div>
      </AdminHead>
      <div className="grid gap-3 sm:grid-cols-3 md:gap-5">
        <Stat icon="home" tone="bg-sky-50 text-sky-700" label={t("All shops")} value={String(shops.length)} />
        <Stat icon="cash" tone="bg-emerald-50 text-emerald-700" label={t("On a paid plan")} value={String(running.filter((s) => s.plan !== "trial").length)} />
        <Stat icon="alert" tone="bg-amber-50 text-amber-700" label={t("Expired or off")} value={String(shops.length - running.length)} />
      </div>
      <div className="card overflow-hidden">
        {shops.length === 0 && <Empty icon="home" text={t("No shops yet.")} />}
        <ul className="divide-y divide-slate-100">
          {shops.map((s) => (
            <li key={s.id}>
              <Link href={`/admin/shops/${s.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50">
                <Avatar name={s.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{s.name}</span>
                  <span className="text-sm text-slate-500">{s.owner} {s.phone && <bdi dir="ltr">· {s.phone}</bdi>}</span>
                </span>
                <span className="text-end text-sm">
                  <span className="block font-medium">{t(planNames[s.plan])} <bdi dir="ltr" className="font-normal text-slate-500 tabular-nums max-sm:hidden">{s.ai_used} / {limitsOf(s.plan, s.custom_replies).replies}</bdi></span>
                  <ShopBadge shop={s} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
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
