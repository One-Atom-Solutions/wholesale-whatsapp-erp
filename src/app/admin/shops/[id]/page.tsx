import { Suspense } from "react";
import { notFound } from "next/navigation";
import { listPayments, listShops } from "@/lib/admin";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db";
import { dateTime, rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { limitsOf, planNames } from "@/lib/plans";
import { toggleShop } from "../../actions";
import { Avatar } from "@/components/Icon";
import { Empty } from "@/components/Stat";
import { AdminHead, ShopBadge } from "../../parts";
import { PasswordForm, PaymentForm } from "./Forms";

async function ShopDetail({ params }: PageProps<"/admin/shops/[id]">) {
  await requireAdmin();
  const t = await getT();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_000_000_000) notFound();
  const db = await getDb();
  const [shop] = await listShops(db, id);
  if (!shop) notFound();
  const payments = await listPayments(db, id);
  const limits = limitsOf(shop.plan, shop.custom_replies);

  return (
    <>
      <AdminHead title={shop.name} back="/admin" />
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-5">
          <section className="card p-5">
            <div className="flex flex-wrap items-center gap-3">
              <Avatar name={shop.name} className="size-12" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{shop.owner}</span>
                <bdi dir="ltr" className="text-sm text-slate-500">{shop.phone}</bdi>
              </span>
              <ShopBadge shop={shop} />
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {([
                [t("Plan"), t(planNames[shop.plan])],
                [t("AI replies used"), `${shop.ai_used} / ${limits.replies}`],
                [t("Users"), `${shop.users} / ${limits.users}`],
                [t("Ends"), dateTime(shop.period_end)],
              ]).map(([label, value]) => <div key={label}><dt className="text-sm text-slate-500">{label}</dt><dd className="font-semibold"><bdi>{value}</bdi></dd></div>)}
            </dl>
            <form action={toggleShop} className="mt-5">
              <input type="hidden" name="id" value={shop.id} />
              <input type="hidden" name="active" value={shop.active ? "no" : "yes"} />
              <button className={`btn ${shop.active ? "text-red-700!" : ""}`}>{shop.active ? t("Turn the shop off") : t("Turn the shop on")}</button>
            </form>
          </section>
          <section className="card overflow-hidden">
            <h2 className="px-5 pt-4 pb-3 font-semibold">{t("Payments")}</h2>
            {payments.length === 0 && <Empty icon="cash" text={t("No payments yet.")} />}
            <ul className="divide-y divide-slate-100">
              {payments.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 px-5 py-3 text-sm">
                  <span>
                    <span className="font-medium">{t(planNames[p.plan])} · {t(p.method as "Cash")}</span>
                    <bdi dir="ltr" className="block text-slate-500">{dateTime(p.created_at)} {p.reference}</bdi>
                  </span>
                  <bdi dir="ltr" className="font-semibold tabular-nums">{rs(p.amount)}</bdi>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="space-y-5">
          <PaymentForm key={payments.length} id={shop.id} />
          <PasswordForm id={shop.id} />
        </div>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/admin/shops/[id]">) {
  return (
    <Suspense>
      <ShopDetail {...props} />
    </Suspense>
  );
}
