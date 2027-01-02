import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { getBill } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { dateTime, rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { requireUser } from "@/lib/session";
import { BillBadge } from "../BillBadge";
import { PrintButton } from "./PrintButton";
import { ReturnForms } from "./ReturnForms";

async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const t = await getT();
  const bill = await getBill(await getDb(), user.tenant_id, Number((await params).id));
  if (!bill) notFound();
  const row = (label: string, value: string, bold = false) => (
    <div className={`flex justify-between ${bold ? "font-bold" : ""}`}><span>{label}</span><bdi dir="ltr" className="tabular-nums">{value}</bdi></div>
  );
  return (
    <div className="grid items-start justify-center gap-5 md:grid-cols-[22rem_20rem] print:block">
      <article className="receipt card w-full space-y-2 p-5 text-sm print:border-0 print:p-0 print:shadow-none">
        <h2 className="text-center text-base font-bold">{user.shop}</h2>
        <p className="text-center text-slate-600">{t("Bill")} #{bill.number} · <bdi dir="ltr">{dateTime(bill.created_at)}</bdi></p>
        {bill.cancelled_at && <p className="border-2 border-red-700 py-1 text-center font-bold text-red-700">{t("Cancelled")}</p>}
        {bill.customer && <p>{t("Customer:")} {bill.customer}</p>}
        <ul className="border-y border-dashed border-slate-400 py-2">
          {bill.items.map((i, n) => (
            <li key={n} className="py-1">
              <p>{i.name}</p>
              {row(`${i.qty} × ${rs(i.price)}`, rs(i.qty * i.price))}
              {i.returned > 0 && row(`${t("Returned")} ${i.returned}`, `− ${rs(i.returned * i.price)}`)}
            </li>
          ))}
        </ul>
        {row(t("Total"), rs(bill.total), true)}
        {row(t("Received"), rs(bill.paid))}
        {bill.paid < bill.total && row(t("Udhaar (at billing)"), rs(bill.total - bill.paid), true)}
        {bill.returned > 0 && (
          <div className="border-t border-dashed border-slate-400 pt-2">
            {row(t("Returned"), rs(bill.returned), true)}
            {row(t("Taken off udhaar"), rs(bill.udhaar_cut))}
            {row(t("Cash returned"), rs(bill.returned - bill.udhaar_cut))}
          </div>
        )}
        <p className="pt-2 text-center">{t("Thank you!")}</p>
      </article>
      <div className="space-y-3 print:hidden">
        <section className="card space-y-3 p-5">
          <div className="flex items-center justify-between gap-3"><span className="text-sm text-slate-500">{t("Status")}</span><BillBadge bill={bill} /></div>
          <PrintButton />
          {bill.customer && <Link href={`/dashboard/bills?q=${encodeURIComponent(bill.customer)}`} className="btn w-full">{t("All bills of this customer")}</Link>}
        </section>
        {user.role === "owner" && !bill.cancelled_at && bill.items.some((i) => i.qty > i.returned) && (
          <ReturnForms key={bill.returned} billId={bill.id} items={bill.items} />
        )}
      </div>
    </div>
  );
}

export default function Page({ params }: PageProps<"/dashboard/bills/[id]">) {
  return (
    <PageShell title="Bill" back="/dashboard/bills">
      <Receipt params={params} />
    </PageShell>
  );
}
