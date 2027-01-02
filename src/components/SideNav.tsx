"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logout } from "@/app/(auth)/actions";
import { countUnread } from "@/app/dashboard/chat-actions";
import type { Key } from "@/lib/i18n";
import { Avatar, Icon, type IconName } from "./Icon";
import { LanguageSelect, useT } from "./Lang";

type Item = { href: string; label: Key; icon: IconName; group?: Key; ownerOnly?: boolean; mobile?: boolean };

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
  { href: "/dashboard/training", label: "AI training", icon: "spark", ownerOnly: true },
  { href: "/dashboard/whatsapp", label: "WhatsApp", icon: "phone", ownerOnly: true },
  { href: "/dashboard/settings", label: "Settings", icon: "gear" },
];

export function SideNav({ shopName, logo, userName, isOwner, unread }: { shopName: string; logo: string | null; userName: string; isOwner: boolean; unread: number }) {
  const path = usePathname();
  const t = useT();
  const [more, setMore] = useState(false);
  const [small, setSmall] = useState(false);
  const [live, setLive] = useState<number | null>(null);
  const waiting = live ?? unread;
  const visible = items.filter((i) => isOwner || !i.ownerOnly);
  // The longest matching address wins, so "New bill" does not also light up "Bills".
  const current = visible
    .filter((i) => path === i.href || (i.href !== "/dashboard" && path.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  // Keeps the unread number fresh on every page.
  useEffect(() => {
    const check = () => { if (!document.hidden) countUnread().then(setLive).catch(() => {}); };
    const timer = setInterval(check, 10_000);
    return () => clearInterval(timer);
  }, []);

  const link = (item: Item, className: string, compact = false) => (
    <Link key={item.href} href={item.href} onClick={() => setMore(false)} title={compact ? t(item.label) : undefined} aria-current={item.href === current ? "page" : undefined} className={`relative ${className}`}>
      <Icon name={item.icon} className="size-5 shrink-0" />
      <span className={compact ? "sr-only" : "truncate"}>{t(item.label)}</span>
      {item.icon === "chat" && waiting > 0 && (
        <span className={`grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1.5 text-[11px] font-bold text-white max-md:absolute max-md:start-1/2 max-md:top-1 max-md:ms-1 ${compact ? "absolute end-0.5 top-0" : "ms-auto"}`}>{waiting}</span>
      )}
    </Link>
  );
  const side = "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 aria-[current=page]:bg-(--brand) aria-[current=page]:text-white aria-[current=page]:shadow-sm md:min-h-10";
  const tab = "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium text-slate-500 aria-[current=page]:font-bold aria-[current=page]:text-(--brand)";
  const person = (
    <div className={`flex items-center gap-2.5 ${small ? "md:flex-col" : ""}`}>
      <Avatar name={userName} className="size-9! text-sm" />
      <span className={`min-w-0 flex-1 leading-tight ${small ? "md:hidden" : ""}`}>
        <span className="block text-sm font-semibold wrap-break-word">{userName}</span>
        <span className="text-xs text-slate-500">{isOwner ? t("Owner") : t("Staff")}</span>
      </span>
      <form action={logout}>
        <button aria-label={t("Sign out")} title={t("Sign out")} className="grid size-10 place-items-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-700"><Icon name="exit" className="size-5 rtl:-scale-x-100" /></button>
      </form>
    </div>
  );

  return (
    <>
      <aside className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-e border-slate-200 bg-white md:flex print:hidden ${small ? "w-[72px]" : "w-64"}`}>
        <div className={`flex min-h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-4 py-2 ${small ? "justify-center" : ""}`}>
          {!small && (
            <>
              <Avatar name={shopName} src={logo} className={`size-9! rounded-xl! ${logo ? "" : "bg-(--brand)! text-white!"}`} />
              <span dir="auto" className="min-w-0 flex-1 text-[15px] leading-tight font-semibold wrap-break-word" title={shopName}>{shopName}</span>
            </>
          )}
          <button type="button" aria-label={t("Menu")} aria-expanded={!small} onClick={() => setSmall((v) => !v)} className="-me-1 grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <Icon name="panel" className="size-5 rtl:-scale-x-100" />
          </button>
        </div>
        <nav aria-label={t("Menu")} className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {visible.map((i) => (
            <div key={i.href}>
              {i.group && (small ? <hr className="my-3 border-slate-200" /> : <p className="px-3 pt-5 pb-1.5 text-xs font-semibold text-slate-400">{t(i.group)}</p>)}
              {link(i, `${side} ${small ? "justify-center" : ""}`, small)}
            </div>
          ))}
        </nav>
        <div className="space-y-2 border-t border-slate-200 p-3">
          {!small && <LanguageSelect up />}
          {person}
        </div>
      </aside>

      <nav aria-label={t("Menu")} className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t border-slate-200 bg-white md:hidden print:hidden">
        {visible.filter((i) => i.mobile).map((i) => link(i, tab))}
        <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className={tab}>
          <Icon name="more" className="size-5" />
          <span>{t("More")}</span>
        </button>
      </nav>
      {more && (
        <div className="fixed inset-0 bottom-16 z-30 bg-slate-900/45 md:hidden print:hidden" onClick={() => setMore(false)}>
          <div className="rise absolute inset-x-0 bottom-0 space-y-1 rounded-t-3xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <p className="px-3 pb-2 font-semibold">{shopName}</p>
            {visible.filter((i) => !i.mobile).map((i) => link(i, side))}
            <div className="space-y-3 border-t border-slate-200 pt-3"><LanguageSelect up />{person}</div>
          </div>
        </div>
      )}
    </>
  );
}
