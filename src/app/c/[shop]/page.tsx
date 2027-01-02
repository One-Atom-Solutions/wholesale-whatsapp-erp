import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getT } from "@/lib/lang";
import { loadChat } from "./actions";
import { CustomerChat } from "./CustomerChat";
import { findShop } from "./shop";

async function Shop({ params }: { params: Promise<{ shop: string }> }) {
  await connection();
  const t = await getT();
  const slug = (await params).shop;
  const shop = await findShop(slug);
  if (!shop) notFound();
  const linkUrl = shop.whatsapp ? `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(t("Assalam o alaikum, please send me my chat link"))}` : null;
  return <CustomerChat slug={slug} shopName={shop.name} theme={shop.theme} logo={shop.logo} linkUrl={linkUrl} initial={await loadChat(slug)} />;
}

export default async function Page({ params }: PageProps<"/c/[shop]">) {
  const t = await getT();
  return (
    <Suspense fallback={<p className="p-6 text-center text-slate-500">{t("Loading...")}</p>}>
      <Shop params={params} />
    </Suspense>
  );
}
