"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Avatar, Icon } from "@/components/Icon";
import { useT } from "@/components/Lang";
import { rs } from "@/lib/format";
import { stages, type Order, type Stage } from "@/lib/orders";
import { move } from "./actions";
import { stageNames } from "./names";

export type Card = Omit<Order, "created_at"> & { time: string };

const look: Record<Stage, { head: string; column: string; icon: React.ComponentProps<typeof Icon>["name"] }> = {
  new: { head: "bg-sky-100 text-sky-900", column: "bg-sky-50/60", icon: "plus" },
  confirmed: { head: "bg-violet-100 text-violet-900", column: "bg-violet-50/60", icon: "chat" },
  packed: { head: "bg-amber-100 text-amber-900", column: "bg-amber-50/60", icon: "box" },
  delivered: { head: "bg-pink-100 text-pink-900", column: "bg-pink-50/60", icon: "phone" },
  paid: { head: "bg-emerald-100 text-emerald-900", column: "bg-emerald-50/60", icon: "cash" },
};

export function Board({ orders }: { orders: Card[] }) {
  const t = useT();
  const [, start] = useTransition();
  const [over, setOver] = useState<Stage | null>(null);
  // The card moves at once; the server answer replaces this state.
  const [cards, shift] = useOptimistic(orders, (list, change: { id: number; to: Stage | "cancelled" }) =>
    list.flatMap((o) => (o.id !== change.id ? [o] : change.to === "cancelled" ? [] : [{ ...o, status: change.to }])),
  );

  const go = (id: number, to: Stage | "cancelled") =>
    start(async () => {
      shift({ id, to });
      const form = new FormData();
      form.set("id", String(id));
      form.set("to", to);
      await move(form);
    });

  return (
    <div className="flex snap-x items-start gap-3 overflow-x-auto pb-3">
      {stages.map((stage, i) => {
        const column = cards.filter((o) => o.status === stage);
        const next = stages[i + 1];
        const { head, column: tint, icon } = look[stage];
        return (
          <section
            key={stage}
            onDragOver={(e) => { e.preventDefault(); setOver(stage); }}
            onDragLeave={() => setOver((s) => (s === stage ? null : s))}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              const id = Number(e.dataTransfer.getData("order"));
              if (id && cards.some((o) => o.id === id && o.status !== stage)) go(id, stage);
            }}
            className={`flex min-h-[60dvh] min-w-44 flex-1 snap-start flex-col rounded-xl border border-slate-200 p-1.5 ${tint} ${over === stage ? "ring-2 ring-(--brand)" : ""}`}
          >
            <h2 className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium ${head}`}>
              <Icon name={icon} className="size-4" />
              {t(stageNames[stage])}
              <span className="rounded-full bg-white/70 px-1.5 text-xs">{column.length}</span>
            </h2>
            <ul className="mt-1.5 flex-1 space-y-1.5">
              {column.length === 0 && <li className="p-4 text-center text-xs text-slate-400">{t("Nothing here.")}</li>}
              {column.map((o) => (
                <li
                  key={o.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("order", String(o.id))}
                  className="cursor-grab rounded-lg border border-slate-200 bg-white p-2.5 text-sm shadow-xs hover:shadow-sm active:cursor-grabbing"
                >
                  <div className="flex items-center gap-2">
                    <Avatar name={o.customer ?? "#"} className="size-7! text-xs" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{o.customer}</span>
                      {o.phone && <bdi dir="ltr" className="block text-xs text-slate-500">{o.phone}</bdi>}
                    </span>
                  </div>
                  {o.last_message && <p dir="auto" className="mt-2 line-clamp-2 text-xs text-slate-600">{o.last_message}</p>}
                  <ul dir="ltr" className="mt-2 flex flex-wrap gap-1">
                    {o.items.map((item) => (
                      <li key={item.name} className="max-w-full truncate rounded-md bg-violet-50 px-1.5 py-0.5 text-[11px] text-violet-800">{item.qty} × {item.name}</li>
                    ))}
                  </ul>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <bdi dir="ltr" className="text-sm font-semibold text-slate-900 tabular-nums">{rs(o.total)}</bdi>
                    <bdi dir="ltr">{o.time}</bdi>
                  </div>
                  <div className="mt-2 flex gap-1.5 border-t border-slate-100 pt-2 text-xs">
                    <Link
                      href={o.bill_id ? `/dashboard/bills/${o.bill_id}` : `/dashboard/bills/new?order=${o.id}`}
                      className="grid min-h-8 flex-1 place-items-center rounded-md border border-slate-200 hover:bg-slate-50"
                    >
                      {o.bill_id ? t("Bill made") : t("Make bill")}
                    </Link>
                    {next && (
                      <button type="button" title={t("Move to {name}", { name: t(stageNames[next]) })} onClick={() => go(o.id, next)} className="min-h-8 rounded-md bg-(--brand) px-3 text-white">
                        <span aria-hidden="true" className="inline-block rtl:rotate-180">→</span>
                        <span className="sr-only">{t("Move to {name}", { name: t(stageNames[next]) })}</span>
                      </button>
                    )}
                    {stage === "new" && (
                      <button type="button" title={t("Remove")} aria-label={t("Remove")} onClick={() => go(o.id, "cancelled")} className="min-h-8 rounded-md px-2 text-slate-400 hover:bg-red-50 hover:text-red-700">✕</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
