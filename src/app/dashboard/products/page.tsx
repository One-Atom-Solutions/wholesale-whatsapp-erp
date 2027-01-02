import Form from "next/form";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PageShell } from "@/components/PageShell";
import { Empty } from "@/components/Stat";
import { getDb } from "@/lib/db";
import { rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { listProducts, type Product } from "@/lib/products";
import { requireUser } from "@/lib/session";
import { AddProduct, ProductActions } from "./Forms";

const tabs = [["all", "All"], ["low", "Low stock"], ["out", "Out of stock"]] as const;
const columns = "md:grid-cols-[1fr_8rem_8rem_13rem_14rem]";

async function List({ searchParams }: Pick<PageProps<"/dashboard/products">, "searchParams">) {
  const user = await requireUser();
  const t = await getT();
  const isOwner = user.role === "owner";
  const query = await searchParams;
  const q = String(query.q ?? "");
  const show = tabs.find(([id]) => id === query.show)?.[0] ?? "all";
  const found = await listProducts(await getDb(), user.tenant_id, q);
  const inTab = (id: string) => found.filter((p) => id === "all" || (id === "out" ? p.stock === 0 : p.stock <= p.low_stock_at));
  const products = inTab(show);

  const stock = (p: Product) => {
    const [bar, text] = p.stock === 0 ? ["bg-red-500", "text-red-700"] : p.stock <= p.low_stock_at ? ["bg-amber-500", "text-amber-800"] : ["bg-emerald-500", "text-emerald-700"];
    return (
      <div className="max-md:order-last max-md:col-span-2">
        <p className={`text-sm font-semibold ${text}`}>{p.stock === 0 ? t("Out of stock") : t("{n} available", { n: p.stock })}</p>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 md:max-w-36"><div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.min(100, (p.stock / Math.max(1, p.low_stock_at * 4)) * 100)}%` }} /></div>
      </div>
    );
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <nav className="flex flex-wrap gap-2">
          {tabs.map(([id, name]) => <Link key={id} href={`/dashboard/products?${new URLSearchParams({ ...(q && { q }), show: id })}`} aria-current={id === show ? "page" : undefined} className="chip">{t(name)} <span className="opacity-70 tabular-nums">{inTab(id).length}</span></Link>)}
        </nav>
        <Form action="/dashboard/products" className="relative min-w-52 flex-1 md:ms-auto md:max-w-72">
          <input type="hidden" name="show" value={show} />
          <Icon name="search" className="pointer-events-none absolute start-3.5 top-3.5 size-4 text-slate-400" />
          <input name="q" type="search" defaultValue={q} key={q} placeholder={t("Search products")} aria-label={t("Search products")} className="field ps-10!" />
        </Form>
        {isOwner && <AddProduct />}
      </div>
      <div className="card overflow-hidden">
        {products.length === 0 ? (
          <Empty icon="box" text={q || show !== "all" ? t("No product found.") : t("No products yet.")} />
        ) : (
          <>
            <div className={`thead hidden gap-4 md:grid ${columns}`}><span>{t("Name")}</span><span>{t("Sale price")}</span><span>{isOwner && t("Purchase price")}</span><span>{t("Stock")}</span><span /></div>
            <ul className="divide-y divide-slate-100">
              {products.map((p) => (
                <li key={p.id} className={`grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-5 py-3.5 ${columns}`}>
                  <h2 className="min-w-0 font-medium break-words">{p.name}</h2>
                  <bdi dir="ltr" className="font-semibold tabular-nums rtl:md:text-right">{rs(p.price)}</bdi>
                  <bdi dir="ltr" className="hidden text-slate-500 tabular-nums md:block rtl:text-right">{isOwner && (p.cost ? rs(p.cost) : "–")}</bdi>
                  {stock(p)}
                  <div className="max-md:order-last max-md:col-span-2"><ProductActions product={p} isOwner={isOwner} /></div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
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
