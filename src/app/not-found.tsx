import Link from "next/link";
import { Empty } from "@/components/Stat";
import { getT } from "@/lib/lang";

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="grid min-h-dvh place-items-center">
      <Empty icon="search" text={t("This page was not found.")}>
        <Link href="/" className="btn-primary">{t("Go to the home page")}</Link>
      </Empty>
    </main>
  );
}
