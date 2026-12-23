import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { Inbox } from "./Inbox";

async function Dashboard() {
  const user = await requireUser();
  return <Inbox shopName={user.shop} slug={user.slug} userName={user.name} isOwner={user.role === "owner"} />;
}

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6 text-center text-slate-500">Load ho raha hai...</p>}>
      <Dashboard />
    </Suspense>
  );
}
