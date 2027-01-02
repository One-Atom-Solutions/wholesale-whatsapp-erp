import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Icon, type IconName } from "@/components/Icon";
import { LanguageSelect } from "@/components/Lang";
import type { Key } from "@/lib/i18n";
import { getT } from "@/lib/lang";
import { currentUser } from "@/lib/session";

const points: [IconName, Key][] = [
  ["chat", "Every customer chat in one inbox"],
  ["board", "Orders from chat, ready to pack"],
  ["book", "Bills, stock and udhaar always up to date"],
];

// Someone already signed in goes straight to their shop.
async function SkipIfSignedIn() {
  if (await currentUser()) redirect("/dashboard");
  return null;
}

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-2">
      <Suspense><SkipIfSignedIn /></Suspense>
      <section className="hidden flex-col justify-between bg-[#00473c] p-12 text-white lg:flex">
        <p className="flex items-center gap-3 text-lg font-semibold"><span className="grid size-10 place-items-center rounded-xl bg-white/15"><Icon name="box" /></span>Wholesale Portal</p>
        <div>
          <h2 className="max-w-md text-4xl leading-tight font-semibold tracking-tight text-balance rtl:leading-[1.9] rtl:tracking-normal">{t("Chat, orders and stock in one place.")}</h2>
          <ul className="mt-10 space-y-5">
            {points.map(([icon, text]) => <li key={icon} className="flex items-center gap-4 text-white/90"><span className="grid size-10 place-items-center rounded-xl bg-white/10"><Icon name={icon} className="size-5" /></span>{t(text)}</li>)}
          </ul>
        </div>
        <span />
      </section>
      <section className="flex flex-col p-6">
        <div className="self-end"><LanguageSelect /></div>
        <div className="m-auto w-full max-w-sm space-y-6 py-8">{children}</div>
      </section>
    </main>
  );
}
