import { Suspense } from "react";
import { LanguageSelect } from "@/components/Lang";
import { getT } from "@/lib/lang";
import { OpenForm } from "./OpenForm";

async function Content({ params, searchParams }: PageProps<"/c/[shop]/open">) {
  return <OpenForm shop={(await params).shop} k={String((await searchParams).k ?? "")} />;
}

export default async function Page(props: PageProps<"/c/[shop]/open">) {
  const t = await getT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-bold">{t("Your chat")}</h1>
      <Suspense>
        <Content {...props} />
      </Suspense>
      <LanguageSelect />
    </main>
  );
}
