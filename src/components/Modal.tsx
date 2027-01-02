"use client";

import { useState } from "react";
import { Icon } from "./Icon";
import { useT } from "./Lang";

// A button that opens a dialog. Escape, the cross and a tap outside all close it.
export function Modal({ trigger, className = "btn", label, title, children }: {
  trigger: React.ReactNode;
  className?: string;
  label?: string;
  title: string;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const t = useT();
  const close = () => setOpen(false);
  return (
    <>
      <button type="button" className={className} aria-label={label} title={label} onClick={() => setOpen(true)}>{trigger}</button>
      {open && (
        <dialog
          ref={(el) => { if (el && !el.open) el.showModal(); }}
          onClose={close}
          onClick={(e) => e.target === e.currentTarget && close()}
          aria-label={title}
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-start text-slate-900 shadow-2xl"
        >
          <div className="p-5">
            <header className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold break-words">{title}</h2>
              <button type="button" aria-label={t("Close")} onClick={close} className="-me-2 grid size-11 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100"><Icon name="close" className="size-5" /></button>
            </header>
            {children(close)}
          </div>
        </dialog>
      )}
    </>
  );
}
