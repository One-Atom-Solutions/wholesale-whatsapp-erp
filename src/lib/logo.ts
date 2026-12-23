"use client";

import { useSyncExternalStore } from "react";

// Shop logo / DP. Stored in this browser for now; uploaded per shop in Phase 2.
const KEY = "shop-logo";
const EVENT = "shop-logo-change";

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(EVENT, notify);
  };
}

// Centre-crop to a small square so it fits in browser storage.
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  canvas.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 192, 192);
  return canvas.toDataURL("image/png");
}

export function useLogo() {
  const logo = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => null);
  async function setLogo(file: File | null) {
    if (file) localStorage.setItem(KEY, await shrink(file));
    else localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  }
  return { logo, setLogo };
}
