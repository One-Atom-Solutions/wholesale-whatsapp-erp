"use client";

import { useEffect, useRef, useState } from "react";
import { Composer } from "@/components/Composer";
import { Avatar } from "@/components/Icon";
import { LanguageSelect, useT } from "@/components/Lang";
import { MessageList } from "@/components/MessageList";
import type { ChatMessage } from "@/lib/chat";
import { themeVars } from "@/lib/theme";
import { loadChat, sendMessage } from "./actions";

type State = { linked: boolean; messages: ChatMessage[] };

export function CustomerChat({ slug, shopName, linkUrl, theme, logo, initial }: { slug: string; theme: string | null; logo: string | null; shopName: string; linkUrl: string | null; initial: State }) {
  const t = useT();
  const [chat, setChat] = useState(initial);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const lastId = chat.messages.at(-1)?.id;

  useEffect(() => {
    // A hidden tab does not ask, so the shop's ticks turn blue only when the chat is really open.
    const load = () => void (document.hidden || loadChat(slug, true).then(setChat).catch(() => {}));
    load();
    const timer = setInterval(load, 4000);
    document.addEventListener("visibilitychange", load);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [slug]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  async function send(text: string) {
    setError("");
    try {
      const result = await sendMessage(slug, text);
      if (result.error) return setError(result.error), false;
      setChat(await loadChat(slug, true));
      return true;
    } catch {
      setError(t("Check your internet. The message was not sent."));
      return false;
    }
  }

  return (
    <main style={themeVars(theme)} className="mx-auto flex h-dvh w-full max-w-2xl flex-col bg-white sm:shadow-xl">
      <header className="flex items-center gap-3 border-b border-black/10 bg-(--head) px-3 py-2.5 text-(--head-text)">
        <Avatar name={shopName} src={logo} />
        <div className="min-w-0 flex-1">
          <h1 className="font-semibold leading-tight">{shopName}</h1>
          <p className="text-xs opacity-85">{t("Ask for rates and orders here")}</p>
        </div>
        <LanguageSelect bare />
      </header>

      {/* Reversed column: the browser itself keeps the newest message in view. */}
      <div className="chat-wall flex flex-1 flex-col-reverse overflow-y-auto"><div className="mb-auto">
        {chat.messages.length === 0 && (
          <p className="mx-auto mt-3 max-w-xs rounded-lg bg-white p-3 text-center text-sm text-slate-600 shadow-sm">
            {t("Assalam o alaikum! Write your question or order below.")}
          </p>
        )}
        <MessageList messages={chat.messages} isMine={(m) => m.sender === "customer"} label={(m) => (m.sender === "ai" ? t("AI assistant") : undefined)} />
        <div ref={end} className="h-3" />
      </div></div>

      {!chat.linked && linkUrl && (
        <a href={linkUrl} className="border-t border-amber-200 bg-amber-50 px-3 py-2 text-center text-sm text-amber-950">
          <b>{t("Connect with WhatsApp")}</b>: {t("send the message and you will get a link to your chat")}
        </a>
      )}
      {error && <p role="alert" className="bg-red-50 px-3 py-1 text-sm text-red-700">{error}</p>}
      <Composer onSend={send} />
    </main>
  );
}
