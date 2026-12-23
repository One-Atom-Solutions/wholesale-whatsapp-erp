"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/(auth)/actions";
import type { Key } from "@/lib/i18n";
import { useLogo } from "@/lib/logo";
import { Avatar, Icon } from "./Icon";
import { LanguageSelect, useT } from "./Lang";

type Item = { href: string; label: Key; icon: React.ComponentProps<typeof Icon>["name"]; ownerOnly?: boolean; mobile?: boolean };

// "mobile" items sit in the bottom bar; the rest are under "More".
const items: Item[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home", mobile: true },
  { href: "/dashboard/inbox", label: "Inbox", icon: "chat", mobile: true },
  { href: "/dashboard/bills/new", label: "New bill", icon: "plus", mobile: true },
  { href: "/dashboard/bills", label: "Bills", icon: "order" },
  { href: "/dashboard/khata", label: "Khata", icon: "book" },
  { href: "/dashboard/products", label: "Products", icon: "box", mobile: true },
  { href: "/dashboard/staff", label: "Staff", icon: "people", ownerOnly: true },
  { href: "/dashboard/settings", label: "Settings", icon: "gear" },
];

export function SideNav({ shopName, userName, isOwner }: { shopName: string; userName: string; isOwner: boolean }) {
  const path = usePathname();
  const t = useT();
  const { logo } = useLogo();
  const [more, setMore] = useState(false);
  const visible = items.filter((i) => isOwner || !i.ownerOnly);
  // The longest matching address wins, so "New bill" does not also light up "Bills".
  const current = visible
    .filter((i) => path === i.href || (i.href !== "/dashboard" && path.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const link = (item: Item, className: string) => (
    <Link key={item.href} href={item.href} onClick={() => setMore(false)} aria-current={item.href === current ? "page" : undefined} className={className}>
      <Icon name={item.icon} className="size-5 shrink-0" />
      <span>{t(item.label)}</span>
    </Link>
  );
  const side = "flex min-h-11 items-center gap-3 rounded-lg px-3 text-slate-700 hover:bg-slate-100 aria-[current=page]:bg-(--mine) aria-[current=page]:font-semibold aria-[current=page]:text-slate-900";
  const tab = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-slate-600 aria-[current=page]:font-semibold aria-[current=page]:text-(--brand)";
  const signOut = (
    <form action={logout}>
      <button className="min-h-11 w-full px-3 text-start text-sm text-slate-600">{userName} · {t("Sign out")}</button>
    </form>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-e border-slate-200 bg-white p-2 md:flex print:hidden">
        <div className="flex items-center gap-3 px-2 py-3">
          <Avatar name={shopName} src={logo} className="bg-(--brand)! text-white!" />
          <span className="min-w-0 truncate font-semibold">{shopName}</span>
        </div>
        <nav aria-label={t("Menu")} className="flex-1 space-y-1 overflow-y-auto">{visible.map((i) => link(i, side))}</nav>
        <LanguageSelect up />
        {signOut}
      </aside>

      <nav aria-label={t("Menu")} className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t border-slate-200 bg-white md:hidden print:hidden">
        {visible.filter((i) => i.mobile).map((i) => link(i, tab))}
        <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className={tab}>
          <Icon name="more" className="size-5" />
          <span>{t("More")}</span>
        </button>
      </nav>
      {more && (
        <div className="fixed inset-0 bottom-16 z-30 bg-black/30 md:hidden print:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-x-0 bottom-0 space-y-1 rounded-t-2xl bg-white p-3" onClick={(e) => e.stopPropagation()}>
            {visible.filter((i) => !i.mobile).map((i) => link(i, side))}
            {signOut}
          </div>
        </div>
      )}
    </>
  );
}
