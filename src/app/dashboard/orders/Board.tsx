"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { FormError } from "@/components/form";
import { Avatar, Icon } from "@/components/Icon";
import { useT } from "@/components/Lang";
import { Modal } from "@/components/Modal";
import { rs } from "@/lib/format";
import { stages, type Order, type Stage } from "@/lib/orders";
import { move } from "./actions";
import { stageLook, stageNames } from "./names";

export type Card = Omit<Order, "created_at"> & { time: string };
type Target = Stage | "cancelled";

const small = "grid min-h-10 min-w-10 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50";

export function Board({ orders }: { orders: Card[] }) {
  const t = useT();
  const [, start] = useTransition();
  const [over, setOver] = useState<Stage | null>(null);
  const [error, setError] = useState("");
  // The card moves at once; the server answer replaces this state.
  const [cards, shift] = useOptimistic(orders, (list, change: { id: number; to: Target }) =>
    list.flatMap((o) => (o.id !== change.id ? [o] : change.to === "cancelled" ? [] : [{ ...o, status: change.to }])),
  );

  const go = (id: number, to: Target) =>
    start(async () => {
      shift({ id, to });
      const form = new FormData();
      form.set("id", String(id));
      form.set("to", to);
      const result = await move(form).catch(() => ({ error: t("Check your internet and try again.") }));
      setError(result.error ?? "");
    });
  const arrow = (id: number, to: Stage, icon: "prev" | "next", look: string) => {
    const label = t("Move to {name}", { name: t(stageNames[to]) });
    return <button type="button" title={label} aria-label={label} onClick={() => go(id, to)} className={look}><Icon name={icon} className="size-4 rtl:-scale-x-100" /></button>;
  };

  return (
    <>
      <FormError text={error} />
      <div className="-mx-4 flex snap-x scroll-px-4 items-stretch gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:px-0">
        {stages.map((stage, i) => {
          const column = cards.filter((o) => o.status === stage);
          const [before, next] = [stages[i - 1], stages[i + 1]];
          const { head, icon } = stageLook[stage];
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
              className={`flex min-h-[65dvh] min-w-48 flex-1 snap-start flex-col rounded-2xl bg-slate-200/50 p-2 max-sm:min-w-[80vw] ${over === stage ? "ring-2 ring-(--brand)" : ""}`}
            >
              <h2 className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${head}`}>
                <Icon name={icon} className="size-4 shrink-0" />
                <span className="truncate">{t(stageNames[stage])}</span>
                <span className="ms-auto rounded-full bg-white px-2 text-xs font-bold">{column.length}</span>
              </h2>
              <ul className="mt-2 flex-1 space-y-2">
                {column.length === 0 && <li className="rounded-xl border-2 border-dashed border-slate-300/70 p-5 text-center text-sm text-slate-500">{t("Nothing here.")}</li>}
                {column.map((o) => {
                  const customer = o.named ? o.customer! : t("Website visitor #{id}", { id: o.conversation_id ?? "" });
                  return (
                    <li
                      key={o.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("order", String(o.id))}
                      className="cursor-grab rounded-xl border border-slate-200/80 bg-white p-3 text-sm shadow-xs transition hover:shadow-md active:cursor-grabbing"
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar name={customer} className="size-8! text-xs" />
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate font-semibold" title={customer}>{customer}</span>
                          <bdi dir="ltr" className="text-xs text-slate-500">{o.time}</bdi>
                        </span>
                        {stage === "new" && (
                          <Modal title={t("Remove this order?")} label={t("Remove")} trigger={<Icon name="close" className="size-4" />} className="-me-1 grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-700">
                            {(close) => <button type="button" onClick={() => { close(); go(o.id, "cancelled"); }} className="btn-danger w-full">{t("Yes, remove it")}</button>}
                          </Modal>
                        )}
                      </div>
                      <ul className="mt-3 space-y-1 border-y border-slate-100 py-2.5">
                        {o.items.map((item) => (
                          <li key={item.name} className="flex justify-between gap-2"><span className="min-w-0 truncate" title={item.name}>{item.name}</span><bdi dir="ltr" className="shrink-0 font-semibold text-slate-600 tabular-nums">× {item.qty}</bdi></li>
                        ))}
                      </ul>
                      {o.last_message && <p dir="auto" className="mt-2.5 line-clamp-2 text-xs text-slate-500">“{o.last_message}”</p>}
                      <p className="mt-2.5 flex items-baseline justify-between"><span className="text-xs text-slate-500">{t("Total")}</span><bdi dir="ltr" className="text-base font-bold tabular-nums">{rs(o.total)}</bdi></p>
                      <div className="mt-2.5 flex gap-1.5">
                        {before && arrow(o.id, before, "prev", small)}
                        <Link href={o.bill_id ? `/dashboard/bills/${o.bill_id}` : `/dashboard/bills/new?order=${o.id}`} className={`${small} flex-1 text-xs font-semibold`}>{o.bill_id ? t("Open bill") : t("Make bill")}</Link>
                        {next && arrow(o.id, next, "next", "grid min-h-10 min-w-10 place-items-center rounded-lg bg-(--brand) text-white hover:brightness-110")}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
