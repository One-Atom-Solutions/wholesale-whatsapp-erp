"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MessageList } from "@/components/MessageList";
import { Composer } from "@/components/Composer";
import { Avatar, Icon } from "@/components/Icon";
import { useT } from "@/components/Lang";
import { Empty } from "@/components/Stat";
import type { Chat, ChatMessage } from "@/lib/chat";
import { clock, daysAgo, rs, shortDate } from "@/lib/format";
import type { Order } from "@/lib/orders";
import { stageLook, stageNames } from "../orders/names";
import { loadInbox, reply } from "../chat-actions";

const filters = [
  { id: "all", name: "All" },
  { id: "unread", name: "Unread" },
  { id: "staff", name: "Needs staff" },
  { id: "whatsapp", name: "WhatsApp" },
] as const;
const iconButton = "grid size-11 place-items-center rounded-full text-slate-600 hover:bg-black/5";

type Data = { chats: Chat[]; messages: ChatMessage[]; order: Order | null; api: boolean; open: number | null };

export function Inbox({ show }: { show: string }) {
  const t = useT();
  const [active, setActive] = useState<number | null>(null);
  const [filter, setFilter] = useState<string>(filters.some((f) => f.id === show) ? show : "all");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Data>({ chats: [], messages: [], order: null, api: false, open: null });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);

  // New messages arrive by asking the server every few seconds.
  useEffect(() => {
    let stopped = false;
    // A hidden tab must not mark messages as read, so it does not ask.
    const load = () =>
      document.hidden ? undefined : loadInbox(active)
        .then((next) => {
          if (stopped) return;
          setData({ ...next, open: active });
          setLoaded(true);
        })
        .catch(() => {});
    load();
    const timer = setInterval(load, 4000);
    document.addEventListener("visibilitychange", load);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [active]);

  const chats = data.chats.map((c) => (c.whatsapp ? c : { ...c, name: t("Website visitor #{id}", { id: c.id }) }));
  const chat = chats.find((c) => c.id === active) ?? null;
  const messages = data.open === active ? data.messages : [];
  const order = data.open === active ? data.order : null;
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  const visible = chats.filter(
    (c) =>
      (filter === "all" || (filter === "unread" ? c.unread > 0 : filter === "staff" ? c.needs_staff : c.whatsapp)) &&
      `${c.name} ${c.phone ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function send(text: string) {
    if (!active) return false;
    setError("");
    try {
      const result = await reply(active, text);
      if ("error" in result && result.error) return setError(result.error), false;
      if ("warning" in result && result.warning) setError(result.warning);
      setData({ ...(await loadInbox(active)), open: active });
      return true;
    } catch {
      setError(t("Check your internet. The message was not sent."));
      return false;
    }
  }

  return (
    <main className="flex h-[calc(100dvh-4rem)] overflow-hidden bg-white md:h-dvh">
      {/* Chat list */}
      <aside className={`${active ? "hidden md:flex" : "flex"} w-full flex-col border-e border-slate-200 md:w-[340px] md:shrink-0`}>
        <header className="flex h-16 shrink-0 items-center px-4">
          <h1 className="text-lg font-semibold tracking-tight rtl:tracking-normal">{t("Inbox")}</h1>
        </header>
        <div className="space-y-2 px-3 py-2">
          <label className="flex items-center gap-3 rounded-lg bg-[#f0f2f5] px-3 text-slate-500">
            <Icon name="search" className="size-5" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search chats")} aria-label={t("Search chats")} className="min-h-10 min-w-0 flex-1 bg-transparent text-slate-900 outline-none" />
          </label>
          <div className="flex flex-wrap gap-2 whitespace-nowrap">
            {filters.map((f) => (
              <button key={f.id} onClick={() => setFilter(f.id)} aria-pressed={filter === f.id} className="rounded-full bg-[#f0f2f5] px-2.5 py-1.5 text-[13px] text-slate-600 aria-pressed:bg-(--mine) aria-pressed:font-medium aria-pressed:text-slate-900">
                {t(f.name)}
              </button>
            ))}
          </div>
        </div>

        <nav aria-label={t("Chats")} className="flex-1 overflow-y-auto">
          {visible.map((c) => (
              <button key={c.id} onClick={() => { setActive(c.id); setError(""); }} aria-current={c.id === active} className="flex w-full items-center gap-3 ps-3 text-start hover:bg-[#f5f6f6] aria-[current=true]:bg-[#f0f2f5]">
                <Avatar name={c.name} className="size-12" />
                <span className="min-w-0 flex-1 border-b border-slate-100 py-3 pe-3">
                  <span className="flex justify-between gap-2">
                    <span className="truncate font-medium">{c.name}</span>
                    <span className={`shrink-0 text-xs ${c.unread ? "font-semibold text-(--brand)" : "text-slate-500"}`}>{daysAgo(c.last_at) === 0 ? clock(c.last_at) : daysAgo(c.last_at) === 1 ? t("Yesterday") : shortDate(c.last_at)}</span>
                  </span>
                  {c.needs_staff && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">{t("Needs staff")}</span>}
                  <span className="flex items-center justify-between gap-2 text-sm text-slate-500">
                    <span dir="auto" className="truncate">{c.last}</span>
                    {c.unread > 0 && c.id !== active && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-(--brand) px-1 text-xs text-white">{c.unread > 99 ? "99+" : c.unread}</span>}
                  </span>
                </span>
              </button>
          ))}
          {visible.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              {!loaded ? t("Loading...") : data.chats.length ? t("No chat found.") : t("No chats yet. Send a message from the customer chat link.")}
            </p>
          )}
        </nav>
      </aside>

      {/* Conversation */}
      <section className={`${active ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {chat ? (
          <>
            <header className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-3">
              <button aria-label={t("Back")} onClick={() => setActive(null)} className={`${iconButton} md:hidden`}><Icon name="back" className="size-6 rtl:-scale-x-100" /></button>
              <Avatar name={chat.name} />
              <span className="min-w-0 flex-1">
                <h2 className="truncate font-medium">{chat.name}</h2>
                {chat.phone && <p className="text-xs text-slate-500">{chat.phone}</p>}
              </span>
              <Link href={chat.whatsapp ? `/dashboard/bills/new?customer=${encodeURIComponent(chat.name)}` : "/dashboard/bills/new"} className="btn shrink-0"><Icon name="order" className="size-4" />{t("Make a bill")}</Link>
            </header>
            {order && (
              <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-200 bg-white px-4 py-2 text-sm">
                <span className={`badge ${stageLook[order.status].head}`}>{t(stageNames[order.status])}</span>
                <span className="min-w-0 flex-1 truncate text-slate-600">{order.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</span>
                <bdi dir="ltr" className="font-bold tabular-nums">{rs(order.total)}</bdi>
                <Link href={order.bill_id ? `/dashboard/bills/${order.bill_id}` : `/dashboard/bills/new?order=${order.id}`} className="link">{order.bill_id ? t("Open bill") : t("Bill this order")}</Link>
              </div>
            )}
            {/* Reversed column: the browser itself keeps the newest message in view. */}
            <div className="chat-wall flex flex-1 flex-col-reverse overflow-y-auto"><div className="mb-auto md:px-10">
              <MessageList messages={messages} isMine={(m) => m.sender !== "customer"} label={(m) => (m.channel === "whatsapp" ? "WhatsApp" : m.sender === "ai" ? "AI" : undefined)} />
              <div ref={end} className="h-3" />
            </div></div>
            {chat.whatsapp && !data.api && <p className="bg-amber-50 px-3 py-1 text-xs text-amber-900">{t("Replies here go to the portal, not to WhatsApp.")}</p>}
            {error && <p role="alert" className="bg-red-50 px-3 py-1 text-sm text-red-700">{error}</p>}
            <Composer key={chat.id} onSend={send} />
          </>
        ) : (
          <div className="chat-wall grid flex-1 place-items-center"><Empty icon="chat" text={t("Pick a chat from the list.")} /></div>
        )}
      </section>
    </main>
  );
}
