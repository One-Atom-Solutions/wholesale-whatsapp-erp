import { PageShell } from "@/components/PageShell";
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
      <p className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
        {t("Total udhaar:")} <b>{rs(people.reduce((sum, p) => sum + p.balance, 0))}</b>
      </p>
      {people.length === 0 && <p className="p-6 text-center text-slate-500">{t("No one owes anything.")}</p>}
      <ul className="space-y-2">
        {people.map((p) => (
          <li key={p.id} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <div className="flex justify-between gap-3 font-medium">
              <span>{p.name}</span><span className="tabular-nums text-amber-800">{rs(p.balance)}</span>
            </div>
            <PayForm id={p.id} name={p.name} />
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Page() {
  return (
    <PageShell title="Udhaar khata">
      <List />
    </PageShell>
  );
}
