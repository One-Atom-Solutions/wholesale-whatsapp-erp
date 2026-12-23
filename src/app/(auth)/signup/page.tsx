import Link from "next/link";
import { AccountForm } from "@/components/AccountForm";
import { signup } from "../actions";

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-bold">Nayi dukan</h1>
      <AccountForm
        action={signup}
        button="Dukan banayein"
        fields={[
          { name: "shop", label: "Dukan ka naam" },
          { name: "name", label: "Aap ka naam" },
          { name: "phone", label: "Mobile number", type: "tel", hint: "03XXXXXXXXX" },
          { name: "password", label: "Password (kam az kam 8 harf)", type: "password" },
        ]}
      />
      <Link href="/login" className="text-center text-emerald-800 underline">Account pehle se hai</Link>
    </>
  );
}
