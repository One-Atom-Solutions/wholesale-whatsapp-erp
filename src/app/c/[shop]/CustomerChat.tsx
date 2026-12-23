"use client";

import { useEffect, useRef, useState } from "react";
import { Bubble } from "@/components/Bubble";
import { Composer } from "@/components/Composer";
import { Avatar } from "@/components/Icon";
import { LanguageSelect, useT } from "@/components/Lang";
import type { ChatMessage } from "@/lib/chat";
import { useLogo } from "@/lib/logo";
import { clock } from "@/lib/format";
import { useTheme } from "@/lib/theme";
import { loadChat, sendMessage } from "./actions";

type State = { linked: boolean; messages: ChatMessage[] };

export function CustomerChat({ slug, shopName, linkUrl, initial }: { slug: string; shopName: string; linkUrl: string | null; initial: State }) {
  const { vars } = useTheme();
  const { logo } = useLogo();
  const t = useT();
  const [chat, setChat] = useState(initial);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const lastId = chat.messages.at(-1)?.id;

  useEffect(() => {
    const timer = setInterval(() => loadChat(slug).then(setChat).catch(() => {}), 4000);
    return () => clearInterval(timer);
  }, [slug]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  async function send(text: string) {
    setError("");
    try {
      const result = await sendMessage(slug, text);
      if (result.error) return setError(result.error), false;
      setChat(await loadChat(slug));
      return true;
    } catch {
      setError(t("Check your internet. The message was not sent."));
      return false;
    }
  }

  return (
    <main style={vars} className="mx-auto flex h-dvh w-full max-w-2xl flex-col">
      <header className="flex items-center gap-3 border-b border-black/10 bg-(--head) px-3 py-2 text-(--head-text)">
        <Avatar name={shopName} src={logo} />
        <div className="min-w-0 flex-1">
          <h1 className="font-semibold leading-tight">{shopName}</h1>
          <p className="text-xs opacity-85">{t("Ask for rates and orders here")}</p>
        </div>
        <LanguageSelect />
      </header>

      <div className="chat-wall flex-1 space-y-2 overflow-y-auto p-3">
        {chat.messages.length === 0 && (
          <p className="mx-auto max-w-xs rounded-lg bg-white p-3 text-center text-sm text-slate-600 shadow-sm">
            {t("Assalam o alaikum! Write your question or order below.")}
          </p>
        )}
        {chat.messages.map((m) => (
          <Bubble key={m.id} m={{ id: m.id, from: m.sender, text: m.body, time: clock(m.created_at) }} mine={m.sender === "customer"} label={m.sender === "ai" ? t("AI assistant") : undefined} />
        ))}
        <div ref={end} />
      </div>

      {!chat.linked && linkUrl && (
        <a href={linkUrl} className="border-t border-amber-200 bg-amber-50 px-3 py-2 text-center text-sm text-amber-950">
          🟢 <b>{t("Connect with WhatsApp")}</b>: {t("send the message and you will get a link to your chat")}
        </a>
      )}
      {error && <p role="alert" className="bg-red-50 px-3 py-1 text-sm text-red-700">{error}</p>}
      <Composer onSend={send} />
    </main>
  );
}
