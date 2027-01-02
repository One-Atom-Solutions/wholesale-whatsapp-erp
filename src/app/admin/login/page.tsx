import { AccountForm } from "@/components/AccountForm";
import { getT } from "@/lib/lang";
import { signInAdmin } from "../actions";

export default async function Page() {
  const t = await getT();
  return (
    <div className="card mx-auto mt-10 max-w-sm space-y-5 p-6">
      <h1 className="text-xl font-semibold">{t("Super admin")}</h1>
      <AccountForm action={signInAdmin} button={t("Sign in")} fields={[{ name: "password", label: t("Password"), type: "password" }]} />
    </div>
  );
}
