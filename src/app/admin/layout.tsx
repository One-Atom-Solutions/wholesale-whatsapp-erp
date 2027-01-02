import { Icon } from "@/components/Icon";
import { LanguageSelect } from "@/components/Lang";
import { Toaster } from "@/components/Toast";
import { getT } from "@/lib/lang";

export default async function Layout({ children }: LayoutProps<"/admin">) {
  const t = await getT();
  return (
    <>
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
          <span className="flex items-center gap-2.5 font-semibold"><span className="grid size-9 place-items-center rounded-xl bg-slate-900 text-white"><Icon name="lock" className="size-5" /></span>{t("Super admin")}</span>
          <LanguageSelect />
        </div>
      </div>
      <main className="mx-auto w-full max-w-6xl space-y-5 p-4 md:px-8 md:py-6">{children}</main>
      <Toaster />
    </>
  );
}
