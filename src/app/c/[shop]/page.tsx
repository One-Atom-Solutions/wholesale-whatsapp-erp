import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { LINK_REQUEST } from "@/lib/chat";
import { loadChat } from "./actions";
import { CustomerChat } from "./CustomerChat";
import { findShop } from "./shop";

async function Shop({ params }: { params: Promise<{ shop: string }> }) {
  await connection();
  const slug = (await params).shop;
  const shop = await findShop(slug);
  if (!shop) notFound();
  const linkUrl = shop.whatsapp ? `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(LINK_REQUEST)}` : null;
  return <CustomerChat slug={slug} shopName={shop.name} linkUrl={linkUrl} initial={await loadChat(slug)} />;
}

export default function Page({ params }: PageProps<"/c/[shop]">) {
  return (
    <Suspense fallback={<p className="p-6 text-center text-slate-500">Load ho raha hai...</p>}>
      <Shop params={params} />
    </Suspense>
  );
}
