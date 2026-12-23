"use client";

import { useSyncExternalStore } from "react";

import type { Key } from "./i18n";

// Shop colour choice. Stored in this browser for now; saved per shop in Phase 2.
export const themes: { id: string; name: Key; brand: string; mine: string; wall: string; head?: string; headText?: string }[] = [
  { id: "classic", name: "Classic (like a chat app)", brand: "#1daa61", mine: "#d9fdd3", wall: "#f5f1eb", head: "#ffffff", headText: "#111b21" },
  { id: "green", name: "Green", brand: "#008069", mine: "#d9fdd3", wall: "#efeae2" },
  { id: "blue", name: "Blue", brand: "#1565c0", mine: "#d6eaff", wall: "#eaf0f6" },
  { id: "purple", name: "Purple", brand: "#6a3fb5", mine: "#eaddff", wall: "#f0ecf6" },
  { id: "maroon", name: "Maroon", brand: "#9b2c3f", mine: "#ffe0e4", wall: "#f4ecec" },
  { id: "dark", name: "Black", brand: "#1f2c34", mine: "#dce7ec", wall: "#eceff1" },
];

const KEY = "shop-theme";
const EVENT = "shop-theme-change";

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(EVENT, notify);
  };
}

export function useTheme() {
  const id = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => null);
  const theme = themes.find((t) => t.id === id) ?? themes.find((t) => t.id === "green")!;
  const vars = {
    "--brand": theme.brand,
    "--mine": theme.mine,
    "--wall": theme.wall,
    "--head": theme.head ?? theme.brand,
    "--head-text": theme.headText ?? "#ffffff",
  } as React.CSSProperties;
  const setTheme = (next: string) => {
    localStorage.setItem(KEY, next);
    window.dispatchEvent(new Event(EVENT));
  };
  return { theme, vars, setTheme };
}
