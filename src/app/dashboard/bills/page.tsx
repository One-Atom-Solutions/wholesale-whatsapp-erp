import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { recentBills } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { dateTime, rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { requireUser } from "@/lib/session";

async function List() {
  const user = await requireUser();
  const t = await getT();
  const { bills, today } = await recentBills(await getDb(), user.tenant_id);
  return (
    <>
      <p className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
        {t("Today's sale:")} <b>{rs(today.total)}</b> ({t("{n} bills", { n: today.count })})
      </p>
      {bills.length === 0 && <p className="p-6 text-center text-slate-500">{t("No bills yet.")}</p>}
      <ul className="divide-y divide-slate-100 rounded-xl bg-white ring-1 ring-slate-200">
        {bills.map((b) => (
          <li key={b.id}>
            <Link href={`/dashboard/bills/${b.id}`} className="flex justify-between gap-3 px-4 py-3">
              <span>
                <span className="block font-medium">#{b.number} {b.customer ?? t("Cash customer")}</span>
                <bdi dir="ltr" className="block text-sm text-slate-500">{dateTime(b.created_at)}</bdi>
              </span>
              <span className="text-end tabular-nums">
                <span className={b.cancelled_at ? "line-through" : ""}>{rs(b.total)}</span>
                {b.cancelled_at ? (
                  <span className="block text-xs text-red-700">{t("Cancelled")}</span>
                ) : (
                  <>
                    {b.returned > 0 && <span className="block text-xs text-slate-600">{t("Returned")} {rs(b.returned)}</span>}
                    {b.total - b.paid - b.udhaar_cut > 0 && <span className="block text-xs text-amber-800">{t("Udhaar")} {rs(b.total - b.paid - b.udhaar_cut)}</span>}
                  </>
                )}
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
    <PageShell title="Bills">
      <List />
    </PageShell>
  );
}
