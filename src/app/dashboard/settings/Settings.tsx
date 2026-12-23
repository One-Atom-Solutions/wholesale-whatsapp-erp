"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/Icon";
import { LanguageSelect, useT } from "@/components/Lang";
import { useLogo } from "@/lib/logo";
import { themes, useTheme } from "@/lib/theme";

const card = "space-y-3 rounded-xl bg-white p-4 ring-1 ring-slate-200";
const button = "min-h-11 rounded-lg px-4 ring-1 ring-slate-300 hover:bg-slate-50";

export function Settings({ shopName, slug }: { shopName: string; slug: string }) {
  const t = useT();
  const { theme, setTheme } = useTheme();
  const { logo, setLogo } = useLogo();
  const [logoError, setLogoError] = useState("");
  const [copied, setCopied] = useState(false);

  return (
    <>
      <section className={card}>
        <h2 className="font-semibold">{t("Customer chat link")}</h2>
        <p className="text-sm text-slate-500">{t("Anyone with this link can message your shop.")}</p>
        <div className="flex flex-wrap gap-2">
          <button className={button} onClick={() => navigator.clipboard.writeText(`${location.origin}/c/${slug}`).then(() => setCopied(true)).catch(() => {})}>
            {copied ? t("Copied") : t("Copy link")}
          </button>
          <Link href={`/c/${slug}`} className={`${button} inline-flex items-center`}>{t("Open")}</Link>
        </div>
      </section>

      <section className={card}>
        <h2 className="font-semibold">{t("Logo")}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Avatar name={shopName} src={logo} className="size-16 bg-(--brand)! text-white!" />
          <label className={`${button} inline-flex cursor-pointer items-center focus-within:outline-2`}>
            {t("Add the shop logo")}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const input = e.target;
                const file = input.files?.[0];
                if (!file) return;
                setLogoError("");
                await setLogo(file).catch(() => setLogoError(t("That photo did not work. Try another one.")));
                input.value = "";
              }}
            />
          </label>
          {logo && <button onClick={() => setLogo(null)} className="min-h-11 px-2 text-sm text-red-700">{t("Remove logo")}</button>}
        </div>
        {logoError && <p role="alert" className="text-sm text-red-700">{logoError}</p>}
      </section>

      <section className={card}>
        <h2 className="font-semibold">{t("Colour")}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {themes.map((c) => (
            <button key={c.id} onClick={() => setTheme(c.id)} aria-pressed={c.id === theme.id} className={`${button} flex items-center gap-3 text-start aria-pressed:ring-2 aria-pressed:ring-(--brand)`}>
              <span className="size-5 shrink-0 rounded-full" style={{ background: c.brand }} />
              <span className="flex-1">{t(c.name)}</span>
              {c.id === theme.id && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className="font-semibold">{t("Language")}</h2>
        <div className="flex"><LanguageSelect up /></div>
      </section>
    </>
  );
}
