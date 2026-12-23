import type { Metadata } from "next";
import { M_PLUS_Rounded_1c } from "next/font/google";
import { Nav } from "@/components/Nav";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

const round = M_PLUS_Rounded_1c({ weight: ["500", "800"], preload: false, display: "swap", variable: "--font-round" });

export const metadata: Metadata = {
  title: "新人育成ノート",
  description: "商社の営業事務の新人の指導手順・目標・つまずきの声をまとめる、指導者のためのツール",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={round.variable}>
      <body className="font-sans md:flex">
        <Nav />
        <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 md:px-8 md:py-9">
          <StoreProvider>{children}</StoreProvider>
        </main>
      </body>
    </html>
  );
}
