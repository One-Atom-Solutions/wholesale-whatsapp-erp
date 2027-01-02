import Link from "next/link";
import { Avatar, Icon, type IconName } from "@/components/Icon";
import { PageShell } from "@/components/PageShell";
import { Empty, Stat } from "@/components/Stat";
import { balances, listBills, salesWeek } from "@/lib/billing";
import { inbox } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { dateTime, rs } from "@/lib/format";
import { currentLang, getT } from "@/lib/lang";
import { newFacts } from "@/lib/learn";
import { listOrders, stages } from "@/lib/orders";
import { limitsOf, planNames, type PlanId } from "@/lib/plans";
import { listProducts } from "@/lib/products";
import { requireUser } from "@/lib/session";
import { BillBadge } from "./bills/BillBadge";
import { stageLook, stageNames } from "./orders/names";

const Head = ({ title, href, more }: { title: string; href?: string; more?: string }) => (
  <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
    <h2 className="font-semibold">{title}</h2>
    {href && <Link href={href} className="link text-sm">{more}</Link>}
  </div>
);

async function Overview() {
  const user = await requireUser();
  const t = await getT();
  const db = await getDb();
  const week = await salesWeek(db, user.tenant_id);
  const owing = await balances(db, user.tenant_id);
  const chats = await inbox(db, user.tenant_id);
  const low = (await listProducts(db, user.tenant_id)).filter((p) => p.stock <= p.low_stock_at);
  const orders = await listOrders(db, user.tenant_id);
  const recent = (await listBills(db, user.tenant_id)).bills.slice(0, 5);
  const plan = (await db.query<{ plan: string; custom_replies: number; ai_used: number; days_left: number }>(
    `select plan, custom_replies, ai_used, greatest(0, ceil(extract(epoch from period_end - now()) / 86400))::int as days_left
     from tenants where id = $1`,
    [user.tenant_id],
  )).rows[0];

  const today = week[6];
  const yesterday = week[5];
  const allowed = limitsOf(plan.plan, plan.custom_replies).replies;
  const percent = Math.min(100, Math.round((plan.ai_used / allowed) * 100));
  const top = Math.max(1, ...week.map((d) => d.total));
  const weekday = new Intl.DateTimeFormat((await currentLang()) === "ur" ? "ur-PK" : "en-GB", { weekday: "short", timeZone: "UTC" });
  const count = (stage: string) => orders.filter((o) => o.status === stage).length;
  const learned = user.role === "owner" ? await newFacts(db, user.tenant_id) : 0;
  const needsStaff = chats.filter((c) => c.needs_staff).length;

  const todo = ([
    { icon: "chat", tone: "bg-rose-50 text-rose-700", text: t("Chats waiting for staff"), n: needsStaff, href: "/dashboard/inbox?show=staff" },
    { icon: "board", tone: "bg-sky-50 text-sky-700", text: t("New orders to confirm"), n: count("new"), href: "/dashboard/orders" },
    { icon: "box", tone: "bg-amber-50 text-amber-700", text: t("Products running low"), n: low.length, href: "/dashboard/products?show=low" },
    { icon: "spark", tone: "bg-violet-50 text-violet-700", text: t("New things the AI learned"), n: learned, href: "/dashboard/training" },
  ] satisfies { icon: IconName; tone: string; text: string; n: number; href: string }[]).filter((x) => x.n > 0);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
        <Stat icon="cash" tone="bg-emerald-50 text-emerald-700" href="/dashboard/bills" label={t("Today's sale")} value={rs(today.total)} note={t("Bills: {n}", { n: today.count })} />
        <Stat icon="order" tone="bg-sky-50 text-sky-700" href="/dashboard/bills" label={t("Yesterday's sale")} value={rs(yesterday.total)} note={t("Bills: {n}", { n: yesterday.count })} />
        <Stat icon="book" tone="bg-amber-50 text-amber-700" href="/dashboard/khata" label={t("Total udhaar")} value={rs(owing.reduce((sum, p) => sum + p.balance, 0))} note={t("Customers: {n}", { n: owing.length })} />
        <Stat icon="chat" tone="bg-violet-50 text-violet-700" href="/dashboard/inbox?show=unread" label={t("Unread chats")} value={String(chats.filter((c) => c.unread > 0).length)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <Head title={t("Sales, last 7 days")} />
          <p className="px-5 text-2xl font-bold tracking-tight tabular-nums"><bdi dir="ltr">{rs(week.reduce((sum, d) => sum + d.total, 0))}</bdi></p>
          <div dir="ltr" className="flex h-56 items-end gap-2 px-5 pt-4 pb-4 sm:gap-4">
            {week.map((d, i) => (
              <div key={i} title={`${rs(d.total)} · ${t("Bills: {n}", { n: d.count })}`} className="group flex h-full min-w-0 flex-1 flex-col justify-end text-center">
                <span className="truncate pb-1 text-xs font-semibold text-slate-600 tabular-nums">{d.total ? new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(d.total) : ""}</span>
                <span className={`mx-auto block w-full max-w-14 rounded-t-lg transition group-hover:brightness-95 ${d.total === 0 ? "bg-slate-200" : i === 6 ? "bg-(--brand)" : "bg-(--brand)/35"}`} style={{ height: `${Math.max(1.5, (d.total / top) * 74)}%` }} />
                <span className={`border-t border-slate-200 pt-2 text-xs ${i === 6 ? "font-bold" : "text-slate-500"}`}>{i === 6 ? t("Today") : weekday.format(d.day)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card flex flex-col">
          <Head title={t("To do")} />
          {todo.length === 0 && <Empty icon="check" text={t("All done for now.")} />}
          <ul className="flex-1 px-2">
            {todo.map((x) => (
              <li key={x.text}>
                <Link href={x.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${x.tone}`}><Icon name={x.icon} className="size-[18px]" /></span>
                  <span className="min-w-0 flex-1 text-sm font-medium">{x.text}</span>
                  <span className="font-bold tabular-nums">{x.n}</span>
                  <Icon name="next" className="size-4 text-slate-400 rtl:-scale-x-100" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="m-4 rounded-xl bg-slate-50 p-3.5 text-sm">
            <p className="flex justify-between gap-3 font-medium">
              {t("AI replies used")}<bdi dir="ltr" className="tabular-nums">{plan.ai_used.toLocaleString("en-PK")} / {allowed.toLocaleString("en-PK")}</bdi>
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
              <div className={`h-full rounded-full ${percent >= 90 ? "bg-red-600" : percent >= 75 ? "bg-amber-500" : "bg-(--brand)"}`} style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-2 text-slate-500">{t(planNames[plan.plan as PlanId])} · {plan.days_left ? t("Days left: {n}", { n: plan.days_left }) : t("Expired")}</p>
            {(percent >= 100 || !plan.days_left) && <p className="mt-1 font-medium text-red-700">{t("AI replies are paused. Contact us to renew.")}</p>}
          </div>
        </section>
      </div>

      <section className="card pb-4">
        <Head title={t("Orders")} href="/dashboard/orders" more={t("Open board")} />
        <div className="grid grid-cols-2 gap-2 px-5 sm:grid-cols-5">
          {stages.map((stage) => (
            <div key={stage} className={`flex items-center gap-3 rounded-xl px-3.5 py-3 max-sm:last:col-span-2 ${stageLook[stage].head}`}>
              <Icon name={stageLook[stage].icon} className="size-5 shrink-0" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{t(stageNames[stage])}</span>
              <span className="text-lg font-bold tabular-nums">{count(stage)}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <Head title={t("Latest bills")} href="/dashboard/bills" more={t("See all")} />
          {recent.length === 0 && <Empty icon="order" text={t("No bills yet.")} />}
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {recent.map((b) => (
              <li key={b.id}>
                <Link href={`/dashboard/bills/${b.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                  <Avatar name={b.customer ?? "#"} className="size-9! text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{b.customer ?? t("Cash customer")}</span>
                    <span className="text-xs text-slate-500">#{b.number} · <bdi dir="ltr">{dateTime(b.created_at)}</bdi></span>
                  </span>
                  <span className="text-end text-sm">
                    <bdi dir="ltr" className="block font-semibold tabular-nums">{rs(b.total)}</bdi>
                    <BillBadge bill={b} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="card overflow-hidden">
          <Head title={t("Low stock")} href="/dashboard/products?show=low" more={low.length ? t("See all") : undefined} />
          {low.length === 0 && <Empty icon="box" text={t("Nothing is running low.")} />}
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {low.slice(0, 5).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-4 text-sm">
                <span className="min-w-0 truncate font-medium">{p.name}</span>
                <span className={`badge ${p.stock === 0 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>{p.stock === 0 ? t("Out of stock") : t("{n} available", { n: p.stock })}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <PageShell title="Dashboard" subtitle="Your shop at a glance." action={{ href: "/dashboard/bills/new", label: "New bill" }}>
      <Overview />
    </PageShell>
  );
}
