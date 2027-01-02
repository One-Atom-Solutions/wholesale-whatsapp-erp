import { PageShell } from "@/components/PageShell";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/lang";
import { listOrders } from "@/lib/orders";
import { requireUser } from "@/lib/session";
import { Board } from "./Board";

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });

async function Orders() {
  const user = await requireUser();
  const t = await getT();
  const orders = await listOrders(await getDb(), user.tenant_id);
  return (
    <>
      {orders.length === 0 && <p className="card p-4 text-sm text-slate-600">{t("Orders the AI takes in chat appear here.")}</p>}
      <Board orders={orders.map(({ created_at, ...o }) => ({ ...o, time: when.format(created_at) }))} />
    </>
  );
}

export default function Page() {
  return (
    <PageShell title="Orders" subtitle="Drag and drop orders between stages.">
      <Orders />
    </PageShell>
  );
}
