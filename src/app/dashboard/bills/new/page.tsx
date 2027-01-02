import { randomUUID } from "node:crypto";
import { PageShell } from "@/components/PageShell";
import { getDb } from "@/lib/db";
import { getOrder } from "@/lib/orders";
import { listProducts } from "@/lib/products";
import { requireUser } from "@/lib/session";
import { BillForm } from "./BillForm";

async function Content({ searchParams }: { searchParams: Promise<{ customer?: string | string[]; order?: string }> }) {
  const user = await requireUser();
  const db = await getDb();
  const [products, customers] = [
    await listProducts(db, user.tenant_id),
    await db.query<{ name: string }>("select name from customers where tenant_id = $1 order by name", [user.tenant_id]),
  ];
  const query = await searchParams;
  const order = query.order ? await getOrder(db, user.tenant_id, Number(query.order)) : null;
  const initial: Record<number, string> = {};
  const missing: string[] = []; // ordered items that were renamed since
  for (const item of order && !order.bill_id ? order.items : []) {
    const product = products.find((p) => p.name.toLowerCase() === item.name.toLowerCase());
    if (product) initial[product.id] = String(item.qty);
    else missing.push(`${item.qty} × ${item.name}`);
  }
  return (
    <BillForm
      key={randomUUID()} // every visit starts empty
      missing={missing}
      products={products}
      customers={customers.rows.map((c) => c.name)}
      customer={String(query.customer ?? (order?.named ? order.customer : "") ?? "")}
      initial={initial}
      orderId={order && !order.bill_id ? order.id : undefined}
    />
  );
}

export default function Page({ searchParams }: PageProps<"/dashboard/bills/new">) {
  return (
    <PageShell title="New bill" back="/dashboard/bills">
      <Content searchParams={searchParams} />
    </PageShell>
  );
}
