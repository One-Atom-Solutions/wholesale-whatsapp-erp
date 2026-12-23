"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bubble } from "@/components/Bubble";
import { Composer } from "@/components/Composer";
import { Avatar, Icon } from "@/components/Icon";
import type { Chat, ChatMessage } from "@/lib/chat";
import { clock } from "@/lib/format";
import { useLogo } from "@/lib/logo";
import { logout } from "../(auth)/actions";
import { themes, useTheme } from "@/lib/theme";
import { loadInbox, reply } from "./chat-actions";

const filters = [
  { id: "all", name: "Sab" },
  { id: "unread", name: "Naye" },
  { id: "staff", name: "Staff chahiye" },
  { id: "whatsapp", name: "WhatsApp" },
];
const iconButton = "grid size-11 place-items-center rounded-full text-slate-600 hover:bg-black/5";

export function Inbox({ shopName, slug, userName, isOwner }: { shopName: string; slug: string; userName: string; isOwner: boolean }) {
  const { theme, vars, setTheme } = useTheme();
  const { logo, setLogo } = useLogo();
  const [logoError, setLogoError] = useState("");
  const [active, setActive] = useState<number | null>(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [showThemes, setShowThemes] = useState(false);
  const [data, setData] = useState<{ chats: Chat[]; messages: ChatMessage[]; open: number | null }>({ chats: [], messages: [], open: null });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);

  // New messages arrive by asking the server every few seconds.
  useEffect(() => {
    let stopped = false;
    const load = () =>
      loadInbox(active)
        .then((next) => {
          if (stopped) return;
          setData({ ...next, open: active });
          setLoaded(true);
        })
        .catch(() => {});
    load();
    const timer = setInterval(load, 4000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [active]);

  const chat = data.chats.find((c) => c.id === active) ?? null;
  const messages = data.open === active ? data.messages : [];
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  const visible = data.chats.filter(
    (c) =>
      (filter === "all" || (filter === "unread" ? c.unread > 0 : filter === "staff" ? c.needs_staff : c.whatsapp)) &&
      `${c.name} ${c.phone ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function send(text: string) {
    if (!active) return false;
    setError("");
    try {
      const result = await reply(active, text);
      if (result.error) return setError(result.error), false;
      setData({ ...(await loadInbox(active)), open: active });
      return true;
    } catch {
      setError("Internet check karein. Message nahi gaya.");
      return false;
    }
  }

  return (
    <main style={vars} className="flex h-dvh overflow-hidden bg-white">
      {/* Chat list */}
      <aside className={`${active ? "hidden md:flex" : "flex"} w-full flex-col border-r border-slate-200 md:w-[360px] md:shrink-0`}>
        <header className="relative flex items-center gap-3 bg-[#f0f2f5] px-3 py-2">
          <label title="Logo lagayein" className="cursor-pointer rounded-full focus-within:outline-2">
            <Avatar name={shopName} src={logo} className="bg-(--brand)! text-white!" />
            <input
              type="file"
              accept="image/*"
              aria-label="Dukan ka logo lagayein"
              className="sr-only"
              onChange={async (e) => {
                const input = e.target;
                const file = input.files?.[0];
                if (!file) return;
                setLogoError("");
                await setLogo(file).catch(() => setLogoError("Ye photo nahi lagi. Doosri photo try karein."));
                input.value = "";
              }}
            />
          </label>
          <h1 className="flex-1 truncate font-semibold">{shopName}</h1>
          <button aria-label="Color badlein" aria-expanded={showThemes} onClick={() => setShowThemes((s) => !s)} className={iconButton}>
            <Icon name="palette" />
          </button>
          {showThemes && (
            <div className="absolute right-2 top-14 z-10 w-48 rounded-lg bg-white py-1 shadow-lg ring-1 ring-slate-200">
              <p className="px-3 py-1 text-xs font-semibold text-slate-500">Logo</p>
              <p className="px-3 pb-2 text-sm text-slate-600">Upar gol tasveer dabayein.</p>
              {logo && (
                <button onClick={() => setLogo(null)} className="min-h-11 w-full px-3 text-left text-sm text-red-700 hover:bg-slate-100">Logo hatayein</button>
              )}
              <p className="px-3 py-1 text-xs font-semibold text-slate-500">Color</p>
              {themes.map((t) => (
                <button key={t.id} onClick={() => { setTheme(t.id); setShowThemes(false); }} aria-pressed={t.id === theme.id} className="flex min-h-11 w-full items-center gap-3 px-3 text-left hover:bg-slate-100">
                  <span className="size-5 rounded-full" style={{ background: t.brand }} />
                  <span className="flex-1">{t.name}</span>
                  {t.id === theme.id && <span aria-hidden="true">✓</span>}
                </button>
              ))}
            </div>
          )}
        </header>

        <Link href="/dashboard/products" className="mx-3 mt-2 flex min-h-11 items-center justify-between rounded-lg px-3 ring-1 ring-slate-200 hover:bg-slate-50">
          <span>📦 Products aur stock</span>
          <span aria-hidden="true">→</span>
        </Link>
        <div className="mx-3 mt-2 grid grid-cols-3 gap-2 text-center text-sm font-medium">
          <Link href="/dashboard/bills/new" className="rounded-lg bg-(--brand) py-3 text-white">Naya bill</Link>
          <Link href="/dashboard/bills" className="rounded-lg py-3 ring-1 ring-slate-200">Bills</Link>
          <Link href="/dashboard/khata" className="rounded-lg py-3 ring-1 ring-slate-200">Khata</Link>
        </div>
        <div className="mx-3 mt-2 flex flex-wrap items-center gap-x-4 text-sm">
          <Link href={`/c/${slug}`} className="py-2 text-(--brand) underline">Customer chat link</Link>
          {isOwner && <Link href="/dashboard/staff" className="py-2 text-(--brand) underline">Staff</Link>}
          <form action={logout} className="ml-auto">
            <button className="py-2 text-slate-600">{userName} · Bahar jayein</button>
          </form>
        </div>
        {logoError && <p role="alert" className="px-3 pt-2 text-sm text-red-700">{logoError}</p>}
        <div className="space-y-2 px-3 py-2">
          <label className="flex items-center gap-3 rounded-lg bg-[#f0f2f5] px-3 text-slate-500">
            <Icon name="search" className="size-5" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chat dhoondein" aria-label="Chat dhoondein" className="min-h-10 min-w-0 flex-1 bg-transparent text-slate-900 outline-none" />
          </label>
          <div className="flex gap-2">
            {filters.map((f) => (
              <button key={f.id} onClick={() => setFilter(f.id)} aria-pressed={filter === f.id} className="rounded-full bg-[#f0f2f5] px-3 py-1.5 text-sm text-slate-600 aria-pressed:bg-(--mine) aria-pressed:font-medium aria-pressed:text-slate-900">
                {f.name}
              </button>
            ))}
          </div>
        </div>

        <nav aria-label="Chats" className="flex-1 overflow-y-auto">
          {visible.map((c) => (
              <button key={c.id} onClick={() => { setActive(c.id); setError(""); }} aria-current={c.id === active} className="flex w-full items-center gap-3 pl-3 text-left hover:bg-[#f5f6f6] aria-[current=true]:bg-[#f0f2f5]">
                <Avatar name={c.name} className="size-12" />
                <span className="min-w-0 flex-1 border-b border-slate-100 py-3 pr-3">
                  <span className="flex justify-between gap-2">
                    <span className="truncate">{c.name}</span>
                    <span className={`text-xs ${c.unread ? "font-semibold text-(--brand)" : "text-slate-500"}`}>{clock(c.last_at)}</span>
                  </span>
                  {c.needs_staff && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">Staff chahiye</span>}
                  <span className="flex items-center justify-between gap-2 text-sm text-slate-500">
                    <span className="truncate">{c.last}</span>
                    {c.unread > 0 && c.id !== active && <span className="grid size-5 shrink-0 place-items-center rounded-full bg-(--brand) text-xs text-white">{c.unread}</span>}
                  </span>
                </span>
              </button>
          ))}
          {visible.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              {!loaded ? "Load ho raha hai..." : data.chats.length ? "Koi chat nahi mili." : "Abhi koi chat nahi. Customer chat link se message bhejein."}
            </p>
          )}
        </nav>
      </aside>

      {/* Conversation */}
      <section className={`${active ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {chat ? (
          <>
            <header className="flex items-center gap-3 bg-[#f0f2f5] px-3 py-2">
              <button aria-label="Wapas" onClick={() => setActive(null)} className={`${iconButton} md:hidden`}><Icon name="back" /></button>
              <Avatar name={chat.name} />
              <span className="min-w-0 flex-1">
                <h2 className="truncate font-medium">{chat.name}</h2>
                {chat.phone && <p className="text-xs text-slate-500">{chat.phone}</p>}
              </span>
              <Link href={`/dashboard/bills/new?customer=${encodeURIComponent(chat.name)}`} aria-label="Bill banayein" title="Bill banayein" className={iconButton}><Icon name="order" /></Link>
            </header>
            <div className="chat-wall flex-1 space-y-2 overflow-y-auto p-3 md:px-12">
              {messages.map((m) => (
                <Bubble key={m.id} m={{ id: m.id, from: m.sender, text: m.body, time: clock(m.created_at) }} mine={m.sender !== "customer"} label={m.channel === "whatsapp" ? "WhatsApp" : m.sender === "ai" ? "AI" : undefined} />
              ))}
              <div ref={end} />
            </div>
            {chat.whatsapp && <p className="bg-amber-50 px-3 py-1 text-xs text-amber-900">Yahan ka jawab portal par jata hai, WhatsApp par nahi.</p>}
            {error && <p role="alert" className="bg-red-50 px-3 py-1 text-sm text-red-700">{error}</p>}
            <Composer key={chat.id} onSend={send} />
          </>
        ) : (
          <p className="chat-wall grid flex-1 place-items-center p-6 text-slate-500">Baen taraf se chat chunein.</p>
        )}
      </section>
    </main>
  );
}
