import { LanguageSelect } from "@/components/Lang";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-6">{children}<LanguageSelect /></main>;
}
