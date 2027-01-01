import { LanguageSelect } from "@/components/Lang";

export default function Layout({ children }: LayoutProps<"/admin">) {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-3 p-3">
      <div className="flex justify-end"><LanguageSelect /></div>
      {children}
    </main>
  );
}
