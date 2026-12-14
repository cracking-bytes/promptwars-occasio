import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Kalnia, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { Cursor } from "@/components/Cursor";


// Display: Kalnia, a variable serif with width + weight axes (headings "unfold" along them on load).
// Body: Schibsted Grotesk, a sturdy editorial grotesque.
const kalnia = Kalnia({ subsets: ["latin"], axes: ["wdth"], variable: "--font-kalnia", display: "swap" });
const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted", display: "swap" });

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
    <html lang="en" className={`${kalnia.variable} ${schibsted.variable}`}>
      <body className="flex min-h-screen flex-col">
        <noscript>
          <style>{".unfold-wait .ch, .soft-wait { opacity: 1 !important; }"}</style>
        </noscript>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
          Skip to content
        </a>
        {children}
        <Cursor />
      </body>
    </html>
  );
}
