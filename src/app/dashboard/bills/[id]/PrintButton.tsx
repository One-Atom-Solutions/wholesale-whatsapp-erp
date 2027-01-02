"use client";

import { Icon } from "@/components/Icon";
import { useT } from "@/components/Lang";

export function PrintButton() {
  const t = useT();
  return (
    <button onClick={() => window.print()} className="btn-primary w-full">
      <Icon name="print" className="size-4" />{t("Print / PDF")}
    </button>
  );
}
