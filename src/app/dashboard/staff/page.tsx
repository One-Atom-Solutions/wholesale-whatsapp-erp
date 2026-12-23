import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { createStaff, toggleStaff } from "./actions";

async function Staff() {
  const user = await requireUser();
  if (user.role !== "owner") redirect("/dashboard");
  const db = await getDb();
  const { rows } = await db.query<{ id: number; name: string; phone: string; active: boolean }>(
    `select id, name, phone, active from users where tenant_id = $1 and role = 'staff' order by name`,
    [user.tenant_id],
  );
  return (
    <>
      {rows.length === 0 && <p className="text-center text-slate-500">Abhi koi staff nahi.</p>}
      <ul className="space-y-2">
        {rows.map((s) => (
          <li key={s.id} className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{s.name}</span>
              <span className="text-sm text-slate-500">{s.phone} · {s.active ? "Chalu" : "Band"}</span>
            </span>
            <form action={toggleStaff}>
              <input type="hidden" name="id" value={s.id} />
              <input type="hidden" name="active" value={s.active ? "no" : "yes"} />
              <button className="min-h-11 rounded-lg px-4 ring-1 ring-slate-300">{s.active ? "Band karein" : "Chalu karein"}</button>
            </form>
          </li>
        ))}
      </ul>
      <section className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
        <h2 className="mb-3 font-semibold">Naya staff</h2>
        <AccountForm
          action={createStaff}
          button="Staff add karein"
          fields={[
            { name: "name", label: "Naam" },
            { name: "phone", label: "Mobile number", type: "tel", hint: "03XXXXXXXXX" },
            { name: "password", label: "Password (kam az kam 8 harf)", type: "password" },
          ]}
        />
      </section>
    </>
  );
}

export default function Page() {
  return (
    <main className="mx-auto max-w-lg space-y-3 p-3">
      <header className="flex items-center gap-3 py-2">
        <Link href="/dashboard" className="py-1 text-emerald-800">← Inbox</Link>
        <h1 className="text-lg font-semibold">Staff</h1>
      </header>
      <Suspense fallback={<p className="p-6 text-center text-slate-500">Load ho raha hai...</p>}>
        <Staff />
      </Suspense>
    </main>
  );
}
