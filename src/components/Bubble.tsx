"use client";

import { useT } from "./Lang";

const tails = { mine: "M0 0h8L1.5 9.5A2 2 0 0 1 0 10z", other: "M8 0H0l6.5 9.5A2 2 0 0 0 8 10z" };

// mine = sent by the person looking at the screen (right side, ticked)
// first = starts a group, so it gets the tail and a little more room above
export function Bubble({ text, time, mine, first, seen, label }: { text: string; time: string; mine: boolean; first: boolean; seen: boolean; label?: string }) {
  const t = useT();
  const meta = (
    <>
      {time}
      {mine && (
        <svg viewBox="0 5 24 14" aria-hidden="true" className={`h-2.5 w-[17px] shrink-0 ${seen ? "text-[#34a8e0]" : "text-slate-500/80"}`} fill="currentColor">
          <path d="M18 7l-1.4-1.4-6.4 6.3 1.4 1.5zm4.2-1.4L11.7 16.2 7.5 12l-1.4 1.4 5.6 5.6 12-12zM.4 13.4 6 19l1.4-1.4L1.8 12z" />
        </svg>
      )}
    </>
  );
  return (
    <div className={`flex px-3 ${mine ? "justify-end" : "justify-start"} ${first ? "mt-3" : "mt-0.5"}`}>
      <div className={`relative max-w-[85%] rounded-lg px-2.5 py-1.5 text-[15px] leading-snug shadow-[0_1px_0.5px_rgb(11_20_26/0.13)] rtl:leading-loose sm:max-w-[65%] ${mine ? "bg-(--mine)" : "bg-white"} ${first ? (mine ? "rounded-se-none" : "rounded-ss-none") : ""}`}>
        {first && (
          <svg viewBox="0 0 8 10" aria-hidden="true" className={`absolute top-0 h-2.5 w-2 rtl:-scale-x-100 ${mine ? "-end-2 text-(--mine)" : "-start-2 text-white"}`}>
            <path fill="currentColor" d={mine ? tails.mine : tails.other} />
          </svg>
        )}
        {label && <p className="text-[13px] font-semibold text-(--brand)">{label}</p>}
        {/* An invisible copy of the time keeps its place at the end of the last line. */}
        <div dir="auto" className="relative">
          <span className="whitespace-pre-wrap wrap-anywhere">{text}</span>
          <span aria-hidden="true" className="invisible inline-flex h-3 gap-1 ps-3 align-bottom text-[11px] leading-none">{meta}</span>
          <span className="absolute end-0 -bottom-0.5 flex items-center gap-1 text-[11px] leading-none text-slate-500">
            {meta}
            {mine && <span className="sr-only">{seen ? t("seen") : t("sent")}</span>}
          </span>
        </div>
      </div>
    </div>
  );
}
