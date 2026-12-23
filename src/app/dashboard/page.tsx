import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { balances, recentBills } from "@/lib/billing";
import { inbox } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { listProducts } from "@/lib/products";
import { requireUser } from "@/lib/session";

const card = "rounded-xl bg-white p-4 ring-1 ring-slate-200";

async function Overview() {
  const user = await requireUser();
  const t = await getT();
  const db = await getDb();
  const { today } = await recentBills(db, user.tenant_id);
  const udhaar = (await balances(db, user.tenant_id)).reduce((sum, p) => sum + p.balance, 0);
  const chats = await inbox(db, user.tenant_id);
  const low = (await listProducts(db, user.tenant_id)).filter((p) => p.stock <= p.low_stock_at);

  const stat = (href: string, label: string, value: string, note = "") => (
    <Link href={href} className={`${card} block hover:bg-slate-50`}>
      <span className="block text-sm text-slate-500">{label}</span>
      <span className="block text-2xl font-bold tabular-nums"><bdi dir="ltr">{value}</bdi></span>
      {note && <span className="text-sm text-slate-500">{note}</span>}
    </Link>
  );

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {stat("/dashboard/bills", t("Today's sale"), rs(today.total), t("{n} bills", { n: today.count }))}
        {stat("/dashboard/khata", t("Total udhaar"), rs(udhaar))}
        {stat("/dashboard/inbox", t("Needs staff"), String(chats.filter((c) => c.needs_staff).length))}
        {stat("/dashboard/inbox", t("Unread"), String(chats.filter((c) => c.unread > 0).length))}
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
    <PageShell title="Dashboard">
      <Overview />
    </PageShell>
  );
}
