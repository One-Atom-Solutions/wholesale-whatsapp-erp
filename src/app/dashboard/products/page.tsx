import { PageShell } from "@/components/PageShell";
import { getDb } from "@/lib/db";
import { listProducts } from "@/lib/products";
import { rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { requireUser } from "@/lib/session";
import { AddProduct, ProductActions } from "./Forms";

async function List({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const user = await requireUser();
  const t = await getT();
  const isOwner = user.role === "owner";
  const q = String((await searchParams).q ?? "");
  const products = await listProducts(await getDb(), user.tenant_id, q);
  return (
    <>
      <form className="flex max-w-md gap-2">
        <input name="q" defaultValue={q} key={q} placeholder={t("Search products")} aria-label={t("Search products")} className="field min-w-0 flex-1" />
        <button className="btn">{t("Search")}</button>
      </form>
      {isOwner && <AddProduct />}
      {products.length === 0 && (
        <p className="card p-8 text-center text-slate-500">{q ? t("No product found.") : t("No products yet.")}</p>
      )}
      {products.length > 0 && (
        <ul className="card divide-y divide-slate-100">
          {products.map((p) => (
            <li key={p.id} className="grid items-start gap-3 px-4 py-3 md:grid-cols-[1fr_8rem_9rem_18rem]">
              <h2 className="text-sm font-medium break-words md:pt-2.5">{p.name}</h2>
              <bdi dir="ltr" className="text-sm font-semibold tabular-nums md:pt-2.5">{rs(p.price)}</bdi>
              <p className="md:pt-2">
                <span className={`badge ${p.stock === 0 ? "bg-red-50 text-red-700" : p.stock <= p.low_stock_at ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
                  {p.stock === 0 ? t("Out of stock") : t("{n} available", { n: p.stock })}
                </span>
                {p.stock > 0 && p.stock <= p.low_stock_at && <span className="badge ms-1 bg-amber-100 text-amber-900">{t("Low stock")}</span>}
              </p>
              <ProductActions product={p} isOwner={isOwner} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/dashboard/products">) {
  return (
    <PageShell title="Products and stock" wide>
      <List searchParams={searchParams} />
    </PageShell>
  );
}
