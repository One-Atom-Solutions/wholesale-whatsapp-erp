import Link from "next/link";
import { Avatar } from "@/components/Icon";
import { PageShell } from "@/components/PageShell";
import { Empty, Stat } from "@/components/Stat";
import { balances } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { requireUser } from "@/lib/session";
import { PayForm } from "./PayForm";

async function List() {
  const user = await requireUser();
  const t = await getT();
  const people = await balances(await getDb(), user.tenant_id);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:gap-5">
        <Stat icon="book" tone="bg-amber-50 text-amber-700" label={t("Total udhaar")} value={rs(people.reduce((sum, p) => sum + p.balance, 0))} />
        <Stat icon="people" tone="bg-sky-50 text-sky-700" label={t("Customers")} value={String(people.length)} />
      </div>
      <div className="card overflow-hidden">
        {people.length === 0 && <Empty icon="book" text={t("No one owes anything.")} />}
        <ul className="divide-y divide-slate-100">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3.5 md:px-5">
              <Avatar name={p.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{p.name}</span>
                <bdi dir="ltr" className="font-bold text-amber-800 tabular-nums">{rs(p.balance)}</bdi>
              </span>
              <Link href={`/dashboard/bills?q=${encodeURIComponent(p.name)}`} className="btn min-h-10! max-sm:hidden">{t("Bills")}</Link>
              <PayForm id={p.id} name={p.name} balance={p.balance} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <PageShell title="Udhaar khata" subtitle="Who owes you, largest first.">
      <List />
    </PageShell>
  );
}
