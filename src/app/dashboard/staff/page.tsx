import { redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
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
    <>
      {rows.length === 0 && <p className="text-center text-slate-500">{t("No staff yet.")}</p>}
      <ul className="space-y-2">
        {rows.map((s) => (
          <li key={s.id} className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{s.name}</span>
              <span className="text-sm text-slate-500"><bdi dir="ltr">{s.phone}</bdi> · {s.active ? t("Active") : t("Off")}</span>
            </span>
            <form action={toggleStaff}>
              <input type="hidden" name="id" value={s.id} />
              <input type="hidden" name="active" value={s.active ? "no" : "yes"} />
              <button className="min-h-11 rounded-lg px-4 ring-1 ring-slate-300">{s.active ? t("Turn off") : t("Turn on")}</button>
            </form>
          </li>
        ))}
      </ul>
      <section className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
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
