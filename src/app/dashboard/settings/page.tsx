import { PageShell } from "@/components/PageShell";
import { getDb } from "@/lib/db";
import { getLook } from "@/lib/look";
import { requireUser } from "@/lib/session";
import { Settings } from "./Settings";

async function Content() {
  const user = await requireUser();
  const look = await getLook(await getDb(), user.tenant_id);
  return <Settings shopName={user.shop} slug={user.slug} isOwner={user.role === "owner"} theme={look.theme} logo={look.logo} />;
}

export default function Page() {
  return (
    <PageShell title="Settings">
      <Content />
    </PageShell>
  );
}
