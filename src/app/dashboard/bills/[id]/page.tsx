import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { getBill } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { dateTime, rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { requireUser } from "@/lib/session";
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
    <>
      <article className="receipt mx-auto max-w-xs space-y-2 bg-white p-4 text-sm ring-1 ring-slate-200 print:ring-0">
        <h2 className="text-center text-base font-bold">{user.shop}</h2>
        <p className="text-center">{t("Bill")} #{bill.number} · <bdi dir="ltr">{dateTime(bill.created_at)}</bdi></p>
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
      <PrintButton />
      {user.role === "owner" && !bill.cancelled_at && bill.items.some((i) => i.qty > i.returned) && (
        <ReturnForms key={bill.returned} billId={bill.id} requestId={randomUUID()} items={bill.items} />
      )}
    </>
  );
}

export default function Page({ params }: PageProps<"/dashboard/bills/[id]">) {
  return (
    <PageShell title="Bill">
      <Receipt params={params} />
    </PageShell>
  );
}
