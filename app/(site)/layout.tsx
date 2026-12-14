import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="theme-night flex min-h-screen flex-col">
      <SiteHeader />
      <div id="main" className="flex-1">
        {children}
      </div>
      <div className="theme-day">
        <Footer />
      </div>
    </div>
  );
}
