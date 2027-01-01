import Link from "next/link";
import { Suspense } from "react";
import type { Key } from "@/lib/i18n";
import { getT } from "@/lib/lang";

// Title and content area of a dashboard page. The menu comes from dashboard/layout.tsx.
export async function PageShell({ title, subtitle, wide, action, children }: { title: Key; subtitle?: Key; wide?: boolean; action?: { href: string; label: Key }; children: React.ReactNode }) {
  const t = await getT();
  return (
    <main className={`space-y-4 p-4 md:px-6 md:py-5 print:p-0 ${wide ? "" : "max-w-5xl"}`}>
      <header className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t(title)}</h1>
          {subtitle && <p className="text-sm text-slate-500">{t(subtitle)}</p>}
        </div>
        {action && <Link href={action.href} className="btn-primary">{t(action.label)}</Link>}
      </header>
      <Suspense fallback={<p className="p-6 text-center text-slate-500">{t("Loading...")}</p>}>{children}</Suspense>
    </main>
  );
}
