"use client";

import { useState } from "react";
import { Icon } from "./Icon";
import { useT } from "./Lang";

const emojis = ["👍", "🙏", "😊", "✅", "❌", "📦", "💰", "🖊️", "📒", "🚚"];
const tool = "grid size-11 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-black/5 disabled:opacity-40";
const round = "grid size-11 shrink-0 place-items-center rounded-full bg-(--brand) text-white shadow-sm disabled:opacity-60";

// onSend returns false when the message did not go, so the text stays in the box.
export function Composer({ onSend }: { onSend: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [busy, setBusy] = useState(false);
  const t = useT();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    if (await onSend(text.trim())) {
      setText("");
      setShowEmoji(false);
    }
    setBusy(false);
  }

  return (
    <div className="chat-wall p-2">
      {showEmoji && (
        <div className="mb-2 flex flex-wrap gap-1">
          {emojis.map((e) => (
            <button key={e} type="button" onClick={() => setText((value) => value + e)} className="size-11 rounded-lg text-2xl hover:bg-white">{e}</button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="flex items-end gap-2">
        <div className="flex min-w-0 flex-1 items-end rounded-3xl bg-white px-1 shadow-[0_1px_0.5px_rgb(11_20_26/0.13)]">
          <button type="button" aria-label={t("Emoji")} aria-expanded={showEmoji} onClick={() => setShowEmoji((s) => !s)} className={tool}><Icon name="smile" /></button>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends, Shift+Enter starts a new line.
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }}
            rows={1}
            dir="auto"
            enterKeyHint="send"
            aria-label={t("Message")}
            placeholder={t("Message")}
            maxLength={2000}
            className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-1 py-2.5 text-base leading-6 outline-none"
          />
          <button type="button" disabled aria-label={t("Photo or file (soon)")} title={t("Soon")} className={tool}><Icon name="clip" /></button>
        </div>
        {text.trim() ? (
          <button type="submit" disabled={busy} aria-label={t("Send")} className={round}><Icon name="send" className="size-5 rtl:-scale-x-100" /></button>
        ) : (
          <button type="button" disabled aria-label={t("Voice (soon)")} title={t("Soon")} className={round}><Icon name="mic" className="size-5" /></button>
        )}
      </form>
    </div>
  );
}
