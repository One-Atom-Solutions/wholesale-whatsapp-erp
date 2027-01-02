"use client";

import { useEffect } from "react";
import { useT } from "@/components/Lang";
import { Empty } from "@/components/Stat";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => console.error(error), [error]);
  return (
    <main className="grid min-h-[80dvh] place-items-center">
      <Empty icon="alert" text={t("Something went wrong. Your saved data is safe.")}>
        <button onClick={retry} className="btn-primary">{t("Try again")}</button>
      </Empty>
    </main>
  );
}
