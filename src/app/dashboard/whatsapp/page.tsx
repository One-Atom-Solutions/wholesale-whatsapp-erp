import Link from "next/link";
import { redirect } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/lang";
import { getAccount } from "@/lib/meta";
import { requireUser } from "@/lib/session";
import { disconnect } from "./actions";
import { ConnectForm } from "./ConnectForm";

const card = "card p-4";

async function Content() {
  const user = await requireUser();
  const t = await getT();
  if (user.role !== "owner") redirect("/dashboard");
  const account = await getAccount(await getDb(), user.tenant_id);
  const portal = process.env.PORTAL_URL || "http://localhost:3000";
  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <section className={card}>
        <h2 className="font-semibold">{t("Chat link (free)")}</h2>
        <p className="mt-2 text-sm text-slate-600">{t("Customers chat on your portal. Meta charges nothing. Put the link in your WhatsApp Business away message.")}</p>
        <Link href="/dashboard/settings" className="mt-3 inline-block text-sm text-(--brand) underline">{t("Get your link")}</Link>
      </section>
      <section className={card}>
        <h2 className="font-semibold">{t("Official WhatsApp API")}</h2>
        <p className="mt-2 text-sm text-slate-600">{t("Replies go inside WhatsApp itself. Meta charges you per message; free allowances and rates are set by Meta.")}</p>
        <p className="mt-3 text-sm text-slate-500">{t("Webhook address")}</p>
        <p dir="ltr" className="rounded-lg bg-slate-100 px-3 py-2 text-sm break-all">{portal}/api/meta</p>
        {account ? (
          <>
            <p className="mt-3 text-sm font-semibold text-emerald-700">{t("Connected")} · <bdi dir="ltr">{account.phone_number_id}</bdi></p>
            <form action={disconnect}>
              <button className="mt-3 min-h-11 rounded-lg border border-red-200 px-4 text-red-700">{t("Disconnect")}</button>
            </form>
          </>
        ) : (
          <ConnectForm />
        )}
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <PageShell title="WhatsApp" wide>
      <Content />
    </PageShell>
  );
}
