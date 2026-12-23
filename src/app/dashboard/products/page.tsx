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
      <form className="flex gap-2">
        <input name="q" defaultValue={q} key={q} placeholder={t("Search products")} aria-label={t("Search products")} className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-base outline-(--brand)" />
        <button className="min-h-11 rounded-lg px-4 ring-1 ring-slate-300">{t("Search")}</button>
      </form>
      {products.length === 0 && (
        <p className="p-6 text-center text-slate-500">{q ? t("No product found.") : t("No products yet.")}</p>
      )}
      {isOwner && <AddProduct />}
      <ul className="grid gap-3 sm:grid-cols-2">
        {products.map((p) => (
          <li key={p.id} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <div className="flex justify-between gap-3">
              <h2 className="font-semibold">{p.name}</h2>
              <span className="shrink-0 tabular-nums">{rs(p.price)}</span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {t("Stock:")} <b>{p.stock}</b>
              {p.stock <= p.low_stock_at && (
                <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                  {p.stock === 0 ? t("Out of stock") : t("Low stock")}
                </span>
              )}
            </p>
            <ProductActions product={p} isOwner={isOwner} />
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/dashboard/products">) {
  return (
    <PageShell title="Products and stock">
      <List searchParams={searchParams} />
    </PageShell>
  );
}
