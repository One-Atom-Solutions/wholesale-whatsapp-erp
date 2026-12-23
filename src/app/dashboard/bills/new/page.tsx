import { randomUUID } from "node:crypto";
import { PageShell } from "@/components/PageShell";
import { getDb } from "@/lib/db";
import { listProducts } from "@/lib/products";
import { requireUser } from "@/lib/session";
import { BillForm } from "./BillForm";

async function Content({ searchParams }: { searchParams: Promise<{ customer?: string | string[] }> }) {
  const user = await requireUser();
  const db = await getDb();
  const [products, customers] = [
    await listProducts(db, user.tenant_id),
    await db.query<{ name: string }>("select name from customers where tenant_id = $1 order by name", [user.tenant_id]),
  ];
  const requestId = randomUUID();
  return (
    <BillForm
      key={requestId}
      requestId={requestId}
      products={products}
      customers={customers.rows.map((c) => c.name)}
      customer={String((await searchParams).customer ?? "")}
    />
  );
}

export default function Page({ searchParams }: PageProps<"/dashboard/bills/new">) {
  return (
    <PageShell title="Naya bill">
      <Content searchParams={searchParams} />
    </PageShell>
  );
}
