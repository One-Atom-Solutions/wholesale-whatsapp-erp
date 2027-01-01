import { Suspense } from "react";
import Link from "next/link";
import { AccountForm } from "@/components/AccountForm";
import { requireAdmin } from "@/lib/admin-session";
import { getT } from "@/lib/lang";
import { createShop } from "../actions";

async function NewShop() {
  await requireAdmin();
  const t = await getT();
  return (
    <>
      <Link href="/admin" className="inline-block py-2 text-emerald-800">{t("Back")}</Link>
      <h1 className="text-xl font-bold">{t("New shop")}</h1>
      <AccountForm
        action={createShop}
        button={t("Create shop")}
        fields={[
          { name: "shop", label: t("Shop name") },
          { name: "name", label: t("Owner name") },
          { name: "phone", label: t("Mobile number"), type: "tel", hint: "03XXXXXXXXX" },
          { name: "password", label: t("Password (at least 8 characters)"), type: "password" },
        ]}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <NewShop />
    </Suspense>
  );
}
