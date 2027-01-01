import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { Stat } from "@/components/Stat";
import { recentBills } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { dateTime, rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { requireUser } from "@/lib/session";

async function List() {
  const user = await requireUser();
  const t = await getT();
  const { bills, today } = await recentBills(await getDb(), user.tenant_id);
  const badge = (b: (typeof bills)[number]) => {
    const due = b.total - b.paid - b.udhaar_cut;
    if (b.cancelled_at) return <span className="badge bg-red-50 text-red-700">{t("Cancelled")}</span>;
    if (due > 0) return <span className="badge bg-amber-50 text-amber-800">{t("Udhaar")} {rs(due)}</span>;
    return <span className="badge bg-emerald-50 text-emerald-700">{t("Paid")}</span>;
  };
  return (
    <>
      <div className="max-w-sm">
        <Stat icon="cash" tone="bg-emerald-50 text-emerald-700" label={t("Today's sale")} value={rs(today.total)} note={t("{n} bills", { n: today.count })} />
      </div>
      {bills.length === 0 && <p className="card p-8 text-center text-slate-500">{t("No bills yet.")}</p>}
      {bills.length > 0 && (
        <ul className="card divide-y divide-slate-100 overflow-hidden">
          {bills.map((b) => (
            <li key={b.id}>
              <Link href={`/dashboard/bills/${b.id}`} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 px-4 py-2.5 text-sm hover:bg-slate-50 md:grid-cols-[3.5rem_1fr_11rem_10rem_7rem]">
                <span className="text-slate-500">#{b.number}</span>
                <span className="truncate font-medium">{b.customer ?? t("Cash customer")}</span>
                <bdi dir="ltr" className="hidden text-slate-500 md:block">{dateTime(b.created_at)}</bdi>
                <span className="hidden md:block">
                  {badge(b)}
                  {b.returned > 0 && !b.cancelled_at && <span className="badge ms-1 bg-slate-100 text-slate-600">{t("Returned")} {rs(b.returned)}</span>}
                </span>
                <span className={`text-end font-semibold tabular-nums ${b.cancelled_at ? "text-slate-400 line-through" : ""}`}>
                  {rs(b.total)}
                  <span className="block font-normal md:hidden">{badge(b)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function Page() {
  return (
    <PageShell title="Bills" action={{ href: "/dashboard/bills/new", label: "New bill" }} wide>
      <List />
    </PageShell>
  );
}
