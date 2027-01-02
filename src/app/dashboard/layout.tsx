import { Suspense } from "react";
import { SideNav } from "@/components/SideNav";
import { Toaster } from "@/components/Toast";
import { unreadChats } from "@/lib/chat";
import { getDb } from "@/lib/db";
import { getLook } from "@/lib/look";
import { requireUser } from "@/lib/session";
import { themeVars } from "@/lib/theme";

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const db = await getDb();
  const look = await getLook(db, user.tenant_id);
  return (
    <div style={themeVars(look.theme)} className="min-h-dvh md:flex">
      <SideNav unread={await unreadChats(db, user.tenant_id)} shopName={user.shop} logo={look.logo} userName={user.name} isOwner={user.role === "owner"} />
      <div className="min-w-0 flex-1 pb-16 md:pb-0 print:pb-0">{children}</div>
      <Toaster />
    </div>
  );
}

export default function Layout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Suspense>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
