import { redirect } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { Empty } from "@/components/Stat";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/lang";
import { limitsOf } from "@/lib/plans";
import { requireUser } from "@/lib/session";
import { AddStaff, StaffRow, type Member } from "./StaffForms";

async function Staff() {
  const user = await requireUser();
  const t = await getT();
  if (user.role !== "owner") redirect("/dashboard");
  const db = await getDb();
  const { rows } = await db.query<Member>(
    `select id, name, phone, active from users where tenant_id = $1 and role = 'staff' order by active desc, name`,
    [user.tenant_id],
  );
  const plan = (await db.query<{ plan: string; custom_replies: number }>(`select plan, custom_replies from tenants where id = $1`, [user.tenant_id])).rows[0];
  const used = rows.filter((s) => s.active).length + 1;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{t("{used} of {n} users in your plan, you included.", { used, n: limitsOf(plan.plan, plan.custom_replies).users })}</p>
        <AddStaff />
      </div>
      <div className="card overflow-hidden">
        {rows.length === 0 && <Empty icon="people" text={t("No staff yet.")} />}
        <ul className="divide-y divide-slate-100">{rows.map((s) => <StaffRow key={s.id} member={s} />)}</ul>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <PageShell title="Staff">
      <Staff />
    </PageShell>
  );
}
