import { AccountForm } from "@/components/AccountForm";
import { getT } from "@/lib/lang";
import { signInAdmin } from "../actions";

export default async function Page() {
  const t = await getT();
  return (
    <div className="mx-auto max-w-sm space-y-3 pt-10">
      <h1 className="text-2xl font-bold">{t("Super admin")}</h1>
      <AccountForm action={signInAdmin} button={t("Sign in")} fields={[{ name: "password", label: t("Password"), type: "password" }]} />
    </div>
  );
}
