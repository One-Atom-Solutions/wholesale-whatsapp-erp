"use client";

import { useT } from "@/components/Lang";

export function PrintButton() {
  const t = useT();
  return (
    <button onClick={() => window.print()} className="min-h-11 w-full rounded-lg bg-(--brand) font-semibold text-white print:hidden">
      {t("Print / PDF")}
    </button>
  );
}
