"use client";

import { Fragment } from "react";
import { Bubble } from "./Bubble";
import { useT } from "./Lang";
import type { ChatMessage } from "@/lib/chat";
import { clock, daysAgo, shortDate } from "@/lib/format";

// Bubbles with a date between different days.
export function MessageList({ messages, isMine, label }: {
  messages: ChatMessage[];
  isMine: (m: ChatMessage) => boolean;
  label: (m: ChatMessage) => string | undefined;
}) {
  const t = useT();
  return messages.map((m, i) => {
    const day = shortDate(m.created_at);
    const ago = daysAgo(m.created_at);
    const newDay = i === 0 || shortDate(messages[i - 1].created_at) !== day;
    return (
      <Fragment key={m.id}>
        {newDay && (
          <p className="mx-auto mt-3 w-fit rounded-lg bg-white/95 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">{ago === 0 ? t("Today") : ago === 1 ? t("Yesterday") : day}</p>
        )}
        <Bubble
          text={m.body}
          time={clock(m.created_at)}
          mine={isMine(m)}
          first={newDay || messages[i - 1].sender !== m.sender}
          seen={m.seen}
          label={newDay || messages[i - 1].sender !== m.sender || messages[i - 1].channel !== m.channel ? label(m) : undefined}
        />
      </Fragment>
    );
  });
}
