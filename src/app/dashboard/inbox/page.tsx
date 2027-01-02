import { Suspense } from "react";
import { Inbox } from "./Inbox";

async function Content({ searchParams }: Pick<PageProps<"/dashboard/inbox">, "searchParams">) {
  const show = String((await searchParams).show ?? "all");
  return <Inbox key={show} show={show} />;
}

export default function Page({ searchParams }: PageProps<"/dashboard/inbox">) {
  return <Suspense><Content searchParams={searchParams} /></Suspense>;
}
