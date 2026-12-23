import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 p-6">
      <h1 className="text-2xl font-bold">Wholesale Portal</h1>
      <p className="text-slate-600">Chat, orders aur stock ek jagah.</p>
      <Link href="/login" className="rounded-xl bg-emerald-700 p-4 text-center font-semibold text-white">Andar aayein</Link>
      <Link href="/signup" className="rounded-xl p-4 text-center font-semibold ring-1 ring-slate-300">Nayi dukan</Link>
    </main>
  );
}
