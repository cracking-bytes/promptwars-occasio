import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div id="main" className="flex-1">
        {children}
      </div>
      <Footer />
    </>
  );
}
