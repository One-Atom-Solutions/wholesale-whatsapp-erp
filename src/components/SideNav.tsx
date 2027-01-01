"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/(auth)/actions";
import type { Key } from "@/lib/i18n";
import { useLogo } from "@/lib/logo";
import { Avatar, Icon } from "./Icon";
import { LanguageSelect, useT } from "./Lang";

type Item = { href: string; label: Key; icon: React.ComponentProps<typeof Icon>["name"]; group?: Key; ownerOnly?: boolean; mobile?: boolean };

// "mobile" items sit in the bottom bar; the rest are under "More". "group" starts a heading.
const items: Item[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home", mobile: true },
  { href: "/dashboard/inbox", label: "Inbox", icon: "chat", mobile: true },
  { href: "/dashboard/orders", label: "Orders", icon: "board", group: "Sales", mobile: true },
  { href: "/dashboard/bills/new", label: "New bill", icon: "plus", mobile: true },
  { href: "/dashboard/bills", label: "Bills", icon: "order" },
  { href: "/dashboard/khata", label: "Khata", icon: "book" },
  { href: "/dashboard/products", label: "Products", icon: "box" },
  { href: "/dashboard/staff", label: "Staff", icon: "people", group: "Account", ownerOnly: true },
  { href: "/dashboard/whatsapp", label: "WhatsApp", icon: "phone", ownerOnly: true },
  { href: "/dashboard/settings", label: "Settings", icon: "gear" },
];

export function SideNav({ shopName, userName, isOwner, unread }: { shopName: string; userName: string; isOwner: boolean; unread: number }) {
  const path = usePathname();
  const t = useT();
  const { logo } = useLogo();
  const [more, setMore] = useState(false);
  const [small, setSmall] = useState(false);
  const visible = items.filter((i) => isOwner || !i.ownerOnly);
  // The longest matching address wins, so "New bill" does not also light up "Bills".
  const current = visible
    .filter((i) => path === i.href || (i.href !== "/dashboard" && path.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const link = (item: Item, className: string, compact = false) => (
    <Link key={item.href} href={item.href} onClick={() => setMore(false)} title={compact ? t(item.label) : undefined} aria-current={item.href === current ? "page" : undefined} className={className}>
      <Icon name={item.icon} className="size-[18px] shrink-0" />
      <span className={compact ? "sr-only" : ""}>{t(item.label)}</span>
      {!compact && item.icon === "chat" && unread > 0 && (
        <span className="ms-auto grid min-w-5 place-items-center max-md:absolute max-md:top-1.5 max-md:start-1/2 max-md:ms-1 rounded-full bg-(--brand) px-1.5 text-[11px] font-semibold text-white">{unread}</span>
      )}
    </Link>
  );
  const side = "flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] text-slate-600 hover:bg-slate-100 hover:text-slate-900 aria-[current=page]:bg-(--brand)/10 aria-[current=page]:font-medium aria-[current=page]:text-(--brand)";
  const tab = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-slate-600 aria-[current=page]:font-semibold aria-[current=page]:text-(--brand)";
  const signOut = (
    <form action={logout}>
      <button className="min-h-11 w-full px-3 text-start text-sm text-slate-600">{userName} · {t("Sign out")}</button>
    </form>
  );

  return (
    <>
      <aside className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-e border-slate-200 bg-white md:flex print:hidden ${small ? "w-16" : "w-60"}`}>
        <div className={`flex h-14 items-center gap-2.5 border-b border-slate-100 px-3 ${small ? "justify-center" : ""}`}>
          {!small && (
            <>
              <Avatar name={shopName} src={logo} className="size-8! rounded-lg! bg-(--brand)! text-sm text-white!" />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{shopName}</span>
            </>
          )}
          <button type="button" aria-label={t("Menu")} aria-expanded={!small} onClick={() => setSmall((v) => !v)} className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <Icon name="panel" className="size-[18px]" />
          </button>
        </div>
        <nav aria-label={t("Menu")} className="flex-1 overflow-y-auto p-2">
          {visible.map((i) => (
            <div key={i.href}>
              {i.group && (small ? <hr className="my-2 border-slate-100" /> : <p className="px-2.5 pt-4 pb-1.5 text-xs text-slate-400">{t(i.group)}</p>)}
              {link(i, `${side} ${small ? "justify-center" : ""}`, small)}
            </div>
          ))}
        </nav>
        {!small && (
          <div className="border-t border-slate-100 p-2">
            <LanguageSelect up />
            <div className="mt-1 flex items-center gap-2.5 rounded-lg px-1">
              <Avatar name={userName} className="size-8! text-sm" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{userName}</span>
              <form action={logout}>
                <button className="min-h-9 px-2 text-xs text-slate-500 hover:text-red-700">{t("Sign out")}</button>
              </form>
            </div>
          </div>
        )}
      </aside>

      <nav aria-label={t("Menu")} className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t border-slate-200 bg-white md:hidden print:hidden">
        {visible.filter((i) => i.mobile).map((i) => link(i, `relative ${tab}`))}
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
