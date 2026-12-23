"use client";

import { useT } from "./Lang";
import type { Message } from "@/lib/format";

// mine = sent by the person looking at the screen (right side, ticked)
export function Bubble({ m, mine, label }: { m: Message; mine: boolean; label?: string }) {
  const t = useT();
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-lg px-2.5 pb-1 pt-1.5 text-start [unicode-bidi:plaintext] text-[15px] leading-snug shadow-sm sm:max-w-[65%] ${mine ? "rounded-se-none bg-(--mine)" : "rounded-ss-none bg-white"}`}>
        {label && <p className="text-xs font-semibold text-(--brand)">{label}</p>}
        <span dir="auto" className="whitespace-pre-wrap break-words">{m.text}</span>
        <span className="float-end ms-3 mt-2 text-[11px] leading-none text-slate-500">
          {m.time}
          {mine && <span aria-label={t("sent")}> ✓</span>}
        </span>
      </div>
    </div>
  );
}
