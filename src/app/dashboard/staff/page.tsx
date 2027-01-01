import { redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
import { Avatar } from "@/components/Icon";
import { PageShell } from "@/components/PageShell";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/lang";
import { requireUser } from "@/lib/session";
import { createStaff, toggleStaff } from "./actions";

async function Staff() {
  const user = await requireUser();
  const t = await getT();
  if (user.role !== "owner") redirect("/dashboard");
  const db = await getDb();
  const { rows } = await db.query<{ id: number; name: string; phone: string; active: boolean }>(
    `select id, name, phone, active from users where tenant_id = $1 and role = 'staff' order by name`,
    [user.tenant_id],
  );
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_22rem]">
      <div className="card divide-y divide-slate-100">
        {rows.length === 0 && <p className="p-8 text-center text-slate-500">{t("No staff yet.")}</p>}
        {rows.map((s) => (
          <div key={s.id} className="flex items-center gap-3 px-4 py-3">
            <Avatar name={s.name} className="size-9! text-sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{s.name}</span>
              <bdi dir="ltr" className="text-xs text-slate-500">{s.phone}</bdi>
            </span>
            <span className={`badge ${s.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{s.active ? t("Active") : t("Off")}</span>
            <form action={toggleStaff}>
              <input type="hidden" name="id" value={s.id} />
              <input type="hidden" name="active" value={s.active ? "no" : "yes"} />
              <button className="btn">{s.active ? t("Turn off") : t("Turn on")}</button>
            </form>
          </div>
        ))}
      </div>
      <section className="card p-4">
        <h2 className="mb-3 font-semibold">{t("New staff member")}</h2>
        <AccountForm
          action={createStaff}
          button={t("Add staff")}
          fields={[
            { name: "name", label: t("Name") },
            { name: "phone", label: t("Mobile number"), type: "tel", hint: "03XXXXXXXXX" },
            { name: "password", label: t("Password (at least 8 characters)"), type: "password" },
          ]}
        />
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <PageShell title="Staff" wide>
      <Staff />
    </PageShell>
  );
}
