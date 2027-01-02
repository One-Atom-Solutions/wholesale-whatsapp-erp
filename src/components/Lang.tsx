"use client";

import { createContext, useContext, useState, useTransition } from "react";
import { setLanguage } from "@/app/language-actions";
import { Icon } from "./Icon";
import { languages, translate, type Key, type Lang, type Params } from "@/lib/i18n";

const Context = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Context value={lang}>{children}</Context>;
}

export function useT() {
  const lang = useContext(Context);
  return (key: Key, params?: Params) => translate(lang, key, params);
}

// Our own menu: the browser's <select> list cannot be styled.
// "bare" is only the globe, for a coloured header.
// "up" opens the menu above the button, for use near the bottom of the screen.
export function LanguageSelect({ up = false, bare = false }: { up?: boolean; bare?: boolean }) {
  const lang = useContext(Context);
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div
      className={`relative w-fit self-center text-sm ${bare ? "" : "text-slate-900"}`}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <button
        type="button"
        aria-label={t("Language")}
        aria-expanded={open}
        disabled={pending}
        onClick={() => setOpen((o) => !o)}
        className={bare ? "grid size-11 place-items-center rounded-full hover:bg-black/10 disabled:opacity-60" : "flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 font-medium ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-60"}
      >
        <Icon name="globe" className={bare ? "size-6" : "size-4 text-slate-500"} />
        {!bare && languages.find((l) => l.id === lang)!.name}
        {!bare && <Icon name="down" className={`size-4 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} />}
      </button>
      {open && (
        <ul className={`absolute z-20 w-44 ${up ? "bottom-full start-0 mb-1" : "end-0 top-full mt-1"} overflow-hidden rounded-xl bg-white py-1 text-slate-900 shadow-lg ring-1 ring-slate-200`}>
          {languages.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                lang={l.id === "ur" ? "ur" : undefined}
                aria-current={l.id === lang}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  start(() => setLanguage(l.id));
                }}
                className="flex min-h-11 w-full items-center justify-between gap-3 px-4 text-start hover:bg-slate-100 aria-[current=true]:font-semibold"
              >
                {l.name}
                {l.id === lang && <Icon name="check" className="size-4 text-emerald-700" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
