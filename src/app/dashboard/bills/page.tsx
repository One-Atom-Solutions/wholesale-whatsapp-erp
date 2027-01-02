import Form from "next/form";
import Link from "next/link";
import { Avatar, Icon } from "@/components/Icon";
import { PageShell } from "@/components/PageShell";
import { Empty } from "@/components/Stat";
import { listBills } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { dateTime, rs } from "@/lib/format";
import { getT } from "@/lib/lang";
import { requireUser } from "@/lib/session";
import { BillBadge } from "./BillBadge";

const tabs = [["all", "All"], ["due", "Udhaar"], ["cancelled", "Cancelled"]] as const;
const columns = "md:grid-cols-[4rem_1fr_9rem_12rem_8rem]";

async function List({ searchParams }: Pick<PageProps<"/dashboard/bills">, "searchParams">) {
  const user = await requireUser();
  const t = await getT();
  const query = await searchParams;
  const q = String(query.q ?? "");
  const show = tabs.find(([id]) => id === query.show)?.[0] ?? "all";
  const page = Math.min(10_000, Math.max(1, Math.trunc(Number(query.page)) || 1));
  const { bills, more } = await listBills(await getDb(), user.tenant_id, { q, show, page });
  const to = (next: { show?: string; page?: number }) => `/dashboard/bills?${new URLSearchParams({ ...(q && { q }), show: next.show ?? show, page: String(next.page ?? 1) })}`;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-2">
          {tabs.map(([id, name]) => <Link key={id} href={to({ show: id })} aria-current={id === show ? "page" : undefined} className="chip">{t(name)}</Link>)}
        </nav>
        <Form action="/dashboard/bills" className="relative w-full sm:w-72">
          <input type="hidden" name="show" value={show} />
          <Icon name="search" className="pointer-events-none absolute start-3.5 top-3.5 size-4 text-slate-400" />
          <input key={q} name="q" type="search" defaultValue={q} placeholder={t("Bill number or customer")} aria-label={t("Bill number or customer")} className="field ps-10!" />
        </Form>
      </div>
      <div className="card overflow-hidden">
        {bills.length === 0 ? (
          <Empty icon="order" text={q || show !== "all" ? t("No bill found.") : t("No bills yet.")} />
        ) : (
          <>
            <div className={`thead hidden gap-4 md:grid ${columns}`}>
              <span>{t("Bill")}</span><span>{t("Customer")}</span><span>{t("Date")}</span><span>{t("Status")}</span><span className="text-end">{t("Total")}</span>
            </div>
            <ul className="divide-y divide-slate-100">
              {bills.map((b) => (
                <li key={b.id}>
                  <Link href={`/dashboard/bills/${b.id}`} className={`grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3 text-sm hover:bg-slate-50 ${columns}`}>
                    <span className="hidden text-slate-500 tabular-nums md:block">#{b.number}</span>
                    <span className="flex min-w-0 items-center gap-3">
                      <Avatar name={b.customer ?? "#"} className="size-9! text-sm" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{b.customer ?? t("Cash customer")}</span>
                        <span className="text-xs text-slate-500 md:hidden">#{b.number} · <bdi dir="ltr">{dateTime(b.created_at)}</bdi></span>
                      </span>
                    </span>
                    <bdi dir="ltr" className="hidden text-slate-500 md:block rtl:text-right">{dateTime(b.created_at)}</bdi>
                    <span className="flex flex-wrap gap-1 max-md:order-last max-md:col-span-2 max-md:ps-12">
                      <BillBadge bill={b} />
                      {b.returned > 0 && !b.cancelled_at && <span className="badge bg-slate-100 text-slate-600">{t("Returned")}&nbsp;<bdi dir="ltr">{rs(b.returned)}</bdi></span>}
                    </span>
                    <bdi dir="ltr" className={`text-end font-semibold tabular-nums ${b.cancelled_at ? "text-slate-400 line-through" : ""}`}>{rs(b.total)}</bdi>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      {(page > 1 || more) && (
        <div className="flex justify-center gap-2">
          {page > 1 && <Link href={to({ page: page - 1 })} className="btn">{t("Newer")}</Link>}
          {more && <Link href={to({ page: page + 1 })} className="btn">{t("Older")}</Link>}
        </div>
      )}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/dashboard/bills">) {
  return (
    <PageShell title="Bills" action={{ href: "/dashboard/bills/new", label: "New bill" }}>
      <List searchParams={searchParams} />
    </PageShell>
  );
}
