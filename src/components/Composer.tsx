"use client";

import { useState } from "react";
import { Icon } from "./Icon";

const emojis = ["👍", "🙏", "😊", "✅", "❌", "📦", "💰", "🖊️", "📒", "🚚"];
const tool = "grid size-11 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-black/5 disabled:opacity-40";

// onSend returns false when the message did not go, so the text stays in the box.
export function Composer({ onSend }: { onSend: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [busy, setBusy] = useState(false);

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
    <div className="bg-[#f0f2f5] p-2">
      {showEmoji && (
        <div className="mb-2 flex flex-wrap gap-1">
          {emojis.map((e) => (
            <button key={e} type="button" onClick={() => setText((t) => t + e)} className="size-11 rounded-lg text-2xl hover:bg-white">{e}</button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="flex items-center gap-1">
        <button type="button" aria-label="Emoji" aria-expanded={showEmoji} onClick={() => setShowEmoji((s) => !s)} className={tool}><Icon name="smile" /></button>
        <button type="button" disabled aria-label="Photo ya file (jald)" title="Jald" className={tool}><Icon name="clip" /></button>
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" placeholder="Message" maxLength={2000} className="min-h-11 min-w-0 flex-1 rounded-full bg-white px-4 text-base outline-(--brand)" />
        {text.trim() ? (
          <button type="submit" disabled={busy} aria-label="Bhejein" className="grid size-11 shrink-0 place-items-center rounded-full bg-(--brand) text-white disabled:opacity-40"><Icon name="send" className="size-5" /></button>
        ) : (
          <button type="button" disabled aria-label="Voice (jald)" title="Jald" className="grid size-11 shrink-0 place-items-center rounded-full bg-(--brand) text-white opacity-40"><Icon name="mic" className="size-5" /></button>
        )}
      </form>
    </div>
  );
}
