import Link from "next/link";
import { Suspense } from "react";
import type { Key } from "@/lib/i18n";
import { getT } from "@/lib/lang";
import { Icon } from "./Icon";

// Title bar and content area of a dashboard page. The menu comes from dashboard/layout.tsx.
export async function PageShell({ title, subtitle, back, action, children }: {
  title: Key;
  subtitle?: Key;
  back?: string;
  action?: { href: string; label: Key };
  children: React.ReactNode;
}) {
  const t = await getT();
  return (
    <main>
      <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2 md:px-8 print:hidden">
        <div className="flex min-w-0 items-center gap-2">
          {back && <Link href={back} aria-label={t("Back")} className="-ms-2 grid size-11 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-100"><Icon name="prev" className="size-5 rtl:-scale-x-100" /></Link>}
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold tracking-tight rtl:tracking-normal">{t(title)}</h1>
            {subtitle && <p className="hidden text-sm text-slate-500 sm:block">{t(subtitle)}</p>}
          </div>
        </div>
        {action && <Link href={action.href} className="btn-primary shrink-0"><Icon name="plus" className="size-4" />{t(action.label)}</Link>}
      </header>
      <div className="mx-auto max-w-7xl space-y-5 p-4 md:px-8 md:py-6 print:p-0">
        <Suspense fallback={<Skeleton label={t("Loading...")} />}>{children}</Suspense>
      </div>
    </main>
  );
}

const Skeleton = ({ label }: { label: string }) => (
  <div role="status" aria-label={label} className="space-y-5 motion-safe:animate-pulse">
    <div className="h-28 rounded-2xl bg-slate-200/70" />
    <div className="h-72 rounded-2xl bg-slate-200/70" />
  </div>
);
