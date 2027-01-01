import { PageShell } from "@/components/PageShell";
import { requireUser } from "@/lib/session";
import { Settings } from "./Settings";

async function Content() {
  const user = await requireUser();
  return <Settings shopName={user.shop} slug={user.slug} />;
}

export default function Page() {
  return (
    <PageShell title="Settings" wide>
      <Content />
    </PageShell>
  );
}
