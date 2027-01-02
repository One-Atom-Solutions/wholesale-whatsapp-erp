import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { LanguageSelect } from "@/components/Lang";
import { getT } from "@/lib/lang";
import { OpenForm } from "./OpenForm";

async function Content({ params, searchParams }: PageProps<"/c/[shop]/open">) {
  return <OpenForm shop={(await params).shop} k={String((await searchParams).k ?? "")} />;
}

export default async function Page(props: PageProps<"/c/[shop]/open">) {
  const t = await getT();
  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <div className="card w-full max-w-sm space-y-5 p-6 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Icon name="chat" className="size-8" /></span>
        <h1 className="text-xl font-semibold">{t("Your chat")}</h1>
        <Suspense>
          <Content {...props} />
        </Suspense>
        <div className="flex justify-center"><LanguageSelect up /></div>
      </div>
    </main>
  );
}
