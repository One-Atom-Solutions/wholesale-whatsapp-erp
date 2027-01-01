import { Suspense } from "react";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listPayments, listShops } from "@/lib/admin";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db";
import { dateTime, rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { limitsOf, planNames } from "@/lib/plans";
import { toggleShop } from "../../actions";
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
      <Link href="/admin" className="inline-block py-2 text-emerald-800">{t("Back")}</Link>
      <section className="space-y-1 rounded-xl bg-white p-4 ring-1 ring-slate-200">
        <h1 className="text-xl font-bold">{shop.name}</h1>
        <p className="text-sm text-slate-600">{shop.owner} · <bdi dir="ltr">{shop.phone}</bdi></p>
        <p>{t("Plan")}: <b>{t(planNames[shop.plan])}</b></p>
        <p>{t("AI replies used")}: <bdi dir="ltr">{shop.ai_used} / {limits.replies}</bdi></p>
        <p>{shop.days_left ? t("{n} days left", { n: shop.days_left }) : t("Expired")}</p>
        <p>{t("Users")}: <bdi dir="ltr">{shop.users} / {limits.users}</bdi></p>
        <form action={toggleShop} className="pt-2">
          <input type="hidden" name="id" value={shop.id} />
          <input type="hidden" name="active" value={shop.active ? "no" : "yes"} />
          <button className={`min-h-11 rounded-lg px-4 font-semibold ring-1 ${shop.active ? "text-red-700 ring-red-300" : "text-emerald-800 ring-emerald-300"}`}>
            {shop.active ? t("Turn the shop off") : t("Turn the shop on")}
          </button>
        </form>
      </section>
      <PaymentForm key={payments.length} id={shop.id} requestId={randomUUID()} />
      <section className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
        <h2 className="font-semibold">{t("Payments")}</h2>
        {payments.length === 0 && <p className="mt-2 text-sm text-slate-500">{t("No payments yet.")}</p>}
        <ul className="divide-y divide-slate-100">
          {payments.map((p) => (
            <li key={p.id} className="flex justify-between gap-3 py-2 text-sm">
              <span>
                {t(planNames[p.plan])} · {t(p.method as "Cash")}
                <bdi dir="ltr" className="block text-slate-500">{dateTime(p.created_at)} {p.reference}</bdi>
              </span>
              <bdi dir="ltr" className="font-medium tabular-nums">{rs(p.amount)}</bdi>
            </li>
          ))}
        </ul>
      </section>
      <PasswordForm id={shop.id} />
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
