import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PageShell } from "@/components/PageShell";
import { balances, recentBills } from "@/lib/billing";
import { inbox } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { rs } from "@/lib/format";
import { currentLang, getT } from "@/lib/lang";
import { listOrders, stages } from "@/lib/orders";
import { limitsOf, planNames, type PlanId } from "@/lib/plans";
import { listProducts } from "@/lib/products";
import { requireUser } from "@/lib/session";
import { stageNames } from "./orders/names";

const card = "card p-4";

async function Overview() {
  const user = await requireUser();
  const t = await getT();
  const db = await getDb();
  const { today } = await recentBills(db, user.tenant_id);
  const udhaar = (await balances(db, user.tenant_id)).reduce((sum, p) => sum + p.balance, 0);
  const chats = await inbox(db, user.tenant_id);
  const low = (await listProducts(db, user.tenant_id)).filter((p) => p.stock <= p.low_stock_at);

  const plan = (await db.query<{ plan: string; custom_replies: number; ai_used: number; days_left: number }>(
    `select plan, custom_replies, ai_used, greatest(0, ceil(extract(epoch from period_end - now()) / 86400))::int as days_left
     from tenants where id = $1`,
    [user.tenant_id],
  )).rows[0];
  const allowed = limitsOf(plan.plan, plan.custom_replies).replies;
  const percent = Math.min(100, Math.round((plan.ai_used / allowed) * 100));

  const orders = await listOrders(db, user.tenant_id);
  const week = (await db.query<{ day: Date; total: number }>(
    `select d::date as day, coalesce(sum(b.total), 0)::int as total
     from generate_series((now() at time zone 'Asia/Karachi')::date - 6, (now() at time zone 'Asia/Karachi')::date, interval '1 day') d
     left join bills b on b.tenant_id = $1 and b.cancelled_at is null and (b.created_at at time zone 'Asia/Karachi')::date = d::date
     group by d order by d`,
    [user.tenant_id],
  )).rows;
  const top = Math.max(1, ...week.map((d) => d.total));
  const weekday = new Intl.DateTimeFormat((await currentLang()) === "ur" ? "ur-PK" : "en-GB", { weekday: "short", timeZone: "UTC" });

  const stat = (icon: React.ComponentProps<typeof Icon>["name"], tone: string, href: string, label: string, value: string, note = "") => (
    <Link href={href} className={`${card} block transition hover:-translate-y-0.5 hover:shadow-md`}>
      <span className={`mb-3 grid size-10 place-items-center rounded-xl ${tone}`}><Icon name={icon} className="size-5" /></span>
      <span className="block text-sm text-slate-500">{label}</span>
      <span className="block text-2xl font-bold tabular-nums"><bdi dir="ltr">{value}</bdi></span>
      {note && <span className="text-sm text-slate-500">{note}</span>}
    </Link>
  );

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stat("cash", "bg-emerald-50 text-emerald-700", "/dashboard/bills", t("Today's sale"), rs(today.total), t("{n} bills", { n: today.count }))}
        {stat("book", "bg-sky-50 text-sky-700", "/dashboard/khata", t("Total udhaar"), rs(udhaar))}
        {stat("alert", "bg-amber-50 text-amber-700", "/dashboard/inbox", t("Needs staff"), String(chats.filter((c) => c.needs_staff).length))}
        {stat("chat", "bg-violet-50 text-violet-700", "/dashboard/inbox", t("Unread"), String(chats.filter((c) => c.unread > 0).length))}
      </div>
      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">{t("Orders")}</h2>
          <Link href="/dashboard/orders" className="text-sm text-(--brand) underline">{t("Open board")}</Link>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center sm:grid-cols-5">
          {stages.map((stage) => (
            <div key={stage} className="rounded-xl bg-slate-50 p-2">
              <span className="block text-xl font-bold tabular-nums">{orders.filter((o) => o.status === stage).length}</span>
              <span className="block truncate text-xs text-slate-500">{t(stageNames[stage])}</span>
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
      <section className={card}>
        <h2 className="font-semibold">{t("Sales, last 7 days")}</h2>
        <div dir="ltr" className="mt-3 flex h-40 items-end gap-2">
          {week.map((d) => (
            <div key={d.day.toISOString()} title={rs(d.total)} className="flex h-full flex-1 flex-col justify-end gap-1 text-center">
              <div className="rounded-t-md bg-(--brand)" style={{ height: `${Math.max(2, (d.total / top) * 80)}%`, opacity: d.total ? 1 : 0.2 }} />
              <span className="text-xs text-slate-500">{weekday.format(d.day)}</span>
              <span className="sr-only">{rs(d.total)}</span>
            </div>
          ))}
        </div>
      </section>
      <section className={card}>
        <div className="flex justify-between gap-3">
          <h2 className="font-semibold">{t("AI replies used")}</h2>
          <bdi dir="ltr" className="tabular-nums">{plan.ai_used} / {allowed}</bdi>
        </div>
        <div className="mt-2 h-2 rounded-full bg-slate-100">
          <div className={`h-2 rounded-full ${percent >= 90 ? "bg-red-600" : percent >= 75 ? "bg-amber-500" : "bg-(--brand)"}`} style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-sm text-slate-500">
          {t(planNames[plan.plan as PlanId])} · {plan.days_left ? t("{n} days left", { n: plan.days_left }) : t("Expired")}
        </p>
        {(percent >= 100 || !plan.days_left) && <p className="mt-1 text-sm text-red-700">{t("AI replies are paused. Contact us to renew.")}</p>}
      </section>
      </div>
      <section className={card}>
        <h2 className="font-semibold">{t("Low stock")}</h2>
        {low.length === 0 && <p className="mt-2 text-sm text-slate-500">{t("Nothing is running low.")}</p>}
        <ul className="divide-y divide-slate-100">
          {low.slice(0, 10).map((p) => (
            <li key={p.id} className="flex justify-between gap-3 py-2">
              <span>{p.name}</span>
              <span className="shrink-0 text-amber-800">{p.stock === 0 ? t("Out of stock") : t("{n} available", { n: p.stock })}</span>
            </li>
          ))}
        </ul>
        {low.length > 0 && <Link href="/dashboard/products" className="inline-block py-2 text-sm text-(--brand) underline">{t("Products and stock")}</Link>}
      </section>
    </>
  );
}

export default function Page() {
  return (
    <PageShell title="Dashboard" subtitle="Your shop at a glance." wide>
      <Overview />
    </PageShell>
  );
}
