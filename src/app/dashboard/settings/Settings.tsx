"use client";

import { startTransition, useState } from "react";
import { FormError, useSave } from "@/components/form";
import { Avatar, Icon } from "@/components/Icon";
import { LanguageSelect, useT } from "@/components/Lang";
import { toast } from "@/components/Toast";
import { themes, themeVars } from "@/lib/theme";
import { newPassword, saveLook } from "./actions";

const card = "card space-y-4 p-5";

// Centre-crop to a small square, so the logo loads fast on a cheap phone.
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  canvas.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 192, 192);
  return canvas.toDataURL("image/webp", 0.9);
}

export function Settings({ shopName, slug, isOwner, theme, logo }: { shopName: string; slug: string; isOwner: boolean; theme: string | null; logo: string | null }) {
  const t = useT();
  const [badPhoto, setBadPhoto] = useState(false);
  const [look, lookAction, saving] = useSave(saveLook);
  const [password, passwordAction, changing] = useSave(newPassword, { done: "Password changed" });
  const current = themes.find((c) => c.id === theme)?.id ?? themes[0].id;

  const save = (name: "theme" | "logo", value: string) => {
    const form = new FormData();
    form.set(name, value);
    startTransition(() => lookAction(form));
  };
  async function copy() {
    const link = `${location.origin}/c/${slug}`;
    // The clipboard needs https or localhost; otherwise show the link to copy by hand.
    try {
      await navigator.clipboard.writeText(link);
      toast(t("Copied"));
    } catch {
      prompt(t("Copy link"), link);
    }
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="space-y-5">
        <section className={card}>
          <div>
            <h2 className="font-semibold">{t("Customer chat link")}</h2>
            <p className="text-sm text-slate-500">{t("Anyone with this link can message your shop.")}</p>
          </div>
          <p dir="ltr" className="truncate rounded-xl bg-slate-100 px-3.5 py-3 text-sm text-slate-700">/c/{slug}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={copy}><Icon name="link" className="size-4" />{t("Copy link")}</button>
            <a href={`/c/${slug}`} target="_blank" rel="noopener" className="btn">{t("Open")}</a>
          </div>
        </section>

        <section className={card}>
          <h2 className="font-semibold">{t("Language")}</h2>
          <LanguageSelect />
        </section>

        <section className={card}>
          <h2 className="font-semibold">{t("Change your password")}</h2>
          <form action={passwordAction} className="space-y-4">
            <label className="label"><span>{t("Current password")}</span><input name="password-now" type="password" required autoComplete="current-password" className="field" /></label>
            <label className="label"><span>{t("New password (at least 8 characters)")}</span><input name="password" type="password" required autoComplete="new-password" className="field" /></label>
            <FormError text={password.error} />
            <button disabled={changing} className="btn-primary">{changing ? t("Saving...") : t("Save")}</button>
          </form>
        </section>
      </div>

      {isOwner && (
        <section className={card}>
          <div>
            <h2 className="font-semibold">{t("Look of your shop")}</h2>
            <p className="text-sm text-slate-500">{t("Your customers and staff see this logo and colour.")}</p>
          </div>
          <div style={themeVars(current)} className="overflow-hidden rounded-2xl border border-slate-200 text-sm">
            <div className="flex items-center gap-3 bg-(--head) px-3 py-2.5 font-semibold text-(--head-text)"><Avatar name={shopName} src={logo} className="size-9!" />{shopName}</div>
            <div className="chat-wall space-y-2 p-4">
              <p className="w-fit rounded-lg rounded-se-none bg-(--mine) px-3 py-1.5 shadow-sm ms-auto">{t("What is the rate of a register?")}</p>
              <p className="w-fit rounded-lg rounded-ss-none bg-white px-3 py-1.5 shadow-sm"><bdi dir="ltr">Rs 220</bdi></p>
            </div>
          </div>
          <h3 className="text-sm font-semibold text-slate-700">{t("Logo")}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <label className="btn cursor-pointer focus-within:outline-2">
              <Icon name="camera" className="size-4" />{t("Add the shop logo")}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={async (e) => {
                  const input = e.target;
                  const file = input.files?.[0];
                  if (!file) return;
                  const image = await shrink(file).catch(() => null);
                  setBadPhoto(!image);
                  if (image) save("logo", image);
                  input.value = "";
                }}
              />
            </label>
            {logo && <button type="button" disabled={saving} onClick={() => save("logo", "")} className="btn text-red-700!">{t("Remove logo")}</button>}
          </div>
          <h3 className="text-sm font-semibold text-slate-700">{t("Colour")}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {themes.map((c) => (
              <button key={c.id} type="button" disabled={saving} onClick={() => save("theme", c.id)} aria-pressed={c.id === current} className="btn justify-start!">
                <span className="size-5 shrink-0 rounded-full" style={{ background: c.brand }} />
                <span className="flex-1 text-start">{t(c.name)}</span>
                {c.id === current && <Icon name="check" className="size-4" />}
              </button>
            ))}
          </div>
          <FormError text={badPhoto ? t("That photo did not work. Try another one.") : look.error} />
        </section>
      )}
    </div>
  );
}
