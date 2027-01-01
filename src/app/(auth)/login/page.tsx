import { AccountForm } from "@/components/AccountForm";
import { getT } from "@/lib/lang";
import { login } from "../actions";

export default async function Page() {
  const t = await getT();
  return (
    <>
      <h1 className="text-2xl font-bold">{t("Sign in to your shop")}</h1>
      <AccountForm
        action={login}
        button={t("Sign in")}
        fields={[
          { name: "phone", label: t("Mobile number"), type: "tel", hint: "03XXXXXXXXX" },
          { name: "password", label: t("Password"), type: "password" },
        ]}
      />
      <p className="text-center text-sm text-slate-500">{t("To open a new shop, contact us.")}</p>
    </>
  );
}
