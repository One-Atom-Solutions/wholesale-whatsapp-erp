import { redirect } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { Empty } from "@/components/Stat";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/lang";
import { listFacts } from "@/lib/learn";
import { requireUser } from "@/lib/session";
import { AddFact, FactRow, LearnNow } from "./Facts";

async function Training() {
  const user = await requireUser();
  const t = await getT();
  if (user.role !== "owner") redirect("/dashboard");
  const facts = await listFacts(await getDb(), user.tenant_id);
  const fresh = facts.filter((f) => f.status === "new");
  const used = facts.filter((f) => f.status === "on");
  return (
    <>
      <p className="max-w-2xl text-slate-600">{t("Every day the AI reads what you and your staff told customers and suggests answers here. It uses them only after your OK.")}</p>
      <div className="flex flex-wrap items-center gap-3"><AddFact /><LearnNow /></div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <h2 className="border-b border-slate-100 px-5 py-4 font-semibold">{t("Needs your OK")} <span className="text-slate-500">{fresh.length || ""}</span></h2>
          {fresh.length === 0 && <Empty icon="check" text={t("Nothing new to check.")} />}
          <ul className="divide-y divide-slate-100">{fresh.map((f) => <FactRow key={f.id} fact={f} />)}</ul>
        </section>
        <section className="card overflow-hidden">
          <h2 className="border-b border-slate-100 px-5 py-4 font-semibold">{t("The AI uses these")} <span className="text-slate-500">{used.length || ""}</span></h2>
          {used.length === 0 && <Empty icon="spark" text={t("No answers yet. Add one, for example your delivery charges.")} />}
          <ul className="divide-y divide-slate-100">{used.map((f) => <FactRow key={f.id} fact={f} />)}</ul>
        </section>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <PageShell title="AI training">
      <Training />
    </PageShell>
  );
}
