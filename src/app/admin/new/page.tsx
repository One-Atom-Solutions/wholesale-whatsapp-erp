import { Suspense } from "react";
import { AccountForm } from "@/components/AccountForm";
import { requireAdmin } from "@/lib/admin-session";
import { getT } from "@/lib/lang";
import { createShop } from "../actions";
import { AdminHead } from "../parts";

async function NewShop() {
  await requireAdmin();
  const t = await getT();
  return (
    <div className="mx-auto max-w-lg space-y-5">
      <AdminHead title={t("New shop")} back="/admin" />
      <div className="card p-5">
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
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <NewShop />
    </Suspense>
  );
}
