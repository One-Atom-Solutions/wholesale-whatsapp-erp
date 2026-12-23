import Link from "next/link";
import { LanguageSelect } from "@/components/Lang";
import { getT } from "@/lib/lang";

export default async function Home() {
  const t = await getT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 p-6">
      <h1 className="text-2xl font-bold">Wholesale Portal</h1>
      <p className="text-slate-600">{t("Chat, orders and stock in one place.")}</p>
      <Link href="/login" className="rounded-xl bg-emerald-700 p-4 text-center font-semibold text-white">{t("Sign in")}</Link>
      <Link href="/signup" className="rounded-xl p-4 text-center font-semibold ring-1 ring-slate-300">{t("New shop")}</Link>
      <LanguageSelect />
    </main>
  );
}
