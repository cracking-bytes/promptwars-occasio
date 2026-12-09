import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Bricolage_Grotesque, Atkinson_Hyperlegible } from "next/font/google";
import "./globals.css";
import { Cursor } from "@/components/Cursor";


const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-atkinson", display: "swap" });

export const metadata: Metadata = {
  title: "Occasio — Every occasion. Every detail.",
  description:
    "Occasio: a context-aware AI event planner. Three agents plan, build and audit your event, adapted to your occasion and backed by code-verified checks.",
};

export const viewport: Viewport = { themeColor: "#f6f7fb", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading request headers renders pages per request, so each response carries a fresh CSP nonce (set in middleware.ts).
  await headers();
  return (
    <html lang="en" className={`${bricolage.variable} ${atkinson.variable}`}>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
          Skip to content
        </a>
        {children}
        <Cursor />
      </body>
    </html>
  );
}
