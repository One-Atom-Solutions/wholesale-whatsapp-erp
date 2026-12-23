import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Nastaliq_Urdu } from "next/font/google";
import { LangProvider } from "@/components/Lang";
import { currentLang } from "@/lib/lang";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const urdu = Noto_Nastaliq_Urdu({ variable: "--font-urdu", subsets: ["arabic"], preload: false });

export const metadata: Metadata = {
  title: "Wholesale Portal",
  description: "Chat, orders and billing for wholesale shops",
};

// The chosen language lives in a cookie, so the page below is rendered per request.
async function Localized({ children }: { children: React.ReactNode }) {
  const lang = await currentLang();
  return (
    <LangProvider lang={lang}>
      <div lang={lang === "ur" ? "ur" : lang === "roman" ? "ur-Latn" : "en"} dir={lang === "ur" ? "rtl" : "ltr"} className="flex min-h-dvh flex-col">
        {children}
      </div>
    </LangProvider>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${urdu.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Suspense>
          <Localized>{children}</Localized>
        </Suspense>
      </body>
    </html>
  );
}
