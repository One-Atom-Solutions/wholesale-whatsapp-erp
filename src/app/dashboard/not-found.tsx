import Link from "next/link";
import { Empty } from "@/components/Stat";
import { getT } from "@/lib/lang";

export default async function NotFound() {
  const t = await getT();
  return (
    <Empty icon="search" text={t("This page was not found.")}>
      <Link href="/dashboard" className="btn-primary">{t("Dashboard")}</Link>
    </Empty>
  );
}
