import { Suspense } from "react";
import { SideNav } from "@/components/SideNav";
import { Theme } from "@/components/Theme";
import { inbox } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/session";

async function Nav() {
  const user = await requireUser();
  const unread = (await inbox(await getDb(), user.tenant_id)).filter((c) => c.unread > 0).length;
  return <SideNav unread={unread} shopName={user.shop} userName={user.name} isOwner={user.role === "owner"} />;
}

export default function Layout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Theme>
      <div className="md:flex">
        <Suspense fallback={<div className="hidden w-60 shrink-0 border-e border-slate-200 bg-white md:block" />}>
          <Nav />
        </Suspense>
        <div className="min-w-0 flex-1 pb-16 md:pb-0 print:pb-0">{children}</div>
      </div>
    </Theme>
  );
}
