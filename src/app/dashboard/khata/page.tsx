import { Avatar } from "@/components/Icon";
import { PageShell } from "@/components/PageShell";
import { Stat } from "@/components/Stat";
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
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat icon="book" tone="bg-amber-50 text-amber-700" label={t("Total udhaar")} value={rs(people.reduce((sum, p) => sum + p.balance, 0))} />
        <Stat icon="people" tone="bg-sky-50 text-sky-700" label={t("Customers")} value={String(people.length)} />
      </div>
      {people.length === 0 && <p className="card p-8 text-center text-slate-500">{t("No one owes anything.")}</p>}
      {people.length > 0 && (
        <ul className="card divide-y divide-slate-100">
          {people.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Avatar name={p.name} className="size-9! text-sm" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
              <bdi dir="ltr" className="font-semibold text-amber-800 tabular-nums">{rs(p.balance)}</bdi>
              <div className="w-full md:w-80"><PayForm id={p.id} name={p.name} /></div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function Page() {
  return (
    <PageShell title="Udhaar khata" wide>
      <List />
    </PageShell>
  );
}
