import Link from "next/link";
import { AccountForm } from "@/components/AccountForm";
import { getT } from "@/lib/lang";
import { signup } from "../actions";

export default async function Page() {
  const t = await getT();
  return (
    <>
      <h1 className="text-2xl font-bold">{t("New shop")}</h1>
      <AccountForm
        action={signup}
        button={t("Create shop")}
        fields={[
          { name: "shop", label: t("Shop name") },
          { name: "name", label: t("Your name") },
          { name: "phone", label: t("Mobile number"), type: "tel", hint: "03XXXXXXXXX" },
          { name: "password", label: t("Password (at least 8 characters)"), type: "password" },
        ]}
      />
      <Link href="/login" className="text-center text-emerald-800 underline">{t("I already have an account")}</Link>
    </>
  );
}
