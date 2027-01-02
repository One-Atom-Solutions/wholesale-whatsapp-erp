"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icon";

const EVENT = "toast";
export const toast = (text: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: text }));

// Short confirmation at the bottom of the screen.
export function Toaster() {
  const [text, setText] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => {
      setText((e as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setText(""), 3000);
    };
    window.addEventListener(EVENT, show);
    return () => {
      window.removeEventListener(EVENT, show);
      clearTimeout(timer);
    };
  }, []);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center md:bottom-6 print:hidden">
      {text && <p className="rise flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg"><Icon name="check" className="size-4 text-emerald-400" />{text}</p>}
    </div>
  );
}
