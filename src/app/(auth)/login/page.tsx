import Link from "next/link";
import { AccountForm } from "@/components/AccountForm";
import { login } from "../actions";

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-bold">Dukan mein aayein</h1>
      <AccountForm
        action={login}
        button="Andar aayein"
        fields={[
          { name: "phone", label: "Mobile number", type: "tel", hint: "03XXXXXXXXX" },
          { name: "password", label: "Password", type: "password" },
        ]}
      />
      <Link href="/signup" className="text-center text-emerald-800 underline">Nayi dukan register karein</Link>
    </>
  );
}
