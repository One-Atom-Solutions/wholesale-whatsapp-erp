import { Suspense } from "react";
import { SideNav } from "@/components/SideNav";
import { Theme } from "@/components/Theme";
import { requireUser } from "@/lib/session";

async function Nav() {
  const user = await requireUser();
  return <SideNav shopName={user.shop} userName={user.name} isOwner={user.role === "owner"} />;
}

export default function Layout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Theme>
      <div className="md:flex">
        <Suspense fallback={<div className="hidden w-56 shrink-0 border-e border-slate-200 bg-white md:block" />}>
          <Nav />
        </Suspense>
        <div className="min-w-0 flex-1 pb-16 md:pb-0 print:pb-0">{children}</div>
      </div>
    </Theme>
  );
}
