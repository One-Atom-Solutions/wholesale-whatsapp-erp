import { Suspense } from "react";
import type { Key } from "@/lib/i18n";
import { getT } from "@/lib/lang";

// Title bar and content area of a dashboard page. The menu comes from dashboard/layout.tsx.
export async function PageShell({ title, children }: { title: Key; children: React.ReactNode }) {
  const t = await getT();
  return (
    <>
      <header className="border-b border-black/10 bg-(--head) px-4 py-3 text-(--head-text) print:hidden">
        <h1 className="font-semibold">{t(title)}</h1>
      </header>
      <main className="mx-auto max-w-3xl space-y-3 p-3">
        <Suspense fallback={<p className="p-6 text-center text-slate-500">{t("Loading...")}</p>}>{children}</Suspense>
      </main>
    </>
  );
}
