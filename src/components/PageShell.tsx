import { Suspense } from "react";
import Link from "next/link";
import { Theme } from "./Theme";

const links = [
  ["/dashboard", "← Inbox"],
  ["/dashboard/bills/new", "Naya bill"],
  ["/dashboard/bills", "Bills"],
  ["/dashboard/khata", "Khata"],
  ["/dashboard/products", "Products"],
];

export function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Theme>
      <header className="border-b border-black/10 bg-(--head) px-4 py-2 text-(--head-text) print:hidden">
        <h1 className="py-1 font-semibold">{title}</h1>
        <nav aria-label="Dukan" className="flex gap-4 overflow-x-auto whitespace-nowrap text-sm">
          {links.map(([href, label]) => <Link key={href} href={href} className="py-2">{label}</Link>)}
        </nav>
      </header>
      <main className="mx-auto max-w-3xl space-y-3 p-3">
        <Suspense fallback={<p className="p-6 text-center text-slate-500">Load ho raha hai...</p>}>{children}</Suspense>
      </main>
    </Theme>
  );
}
