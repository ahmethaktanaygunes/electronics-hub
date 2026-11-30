import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { HElectronicsLogo } from "@/components/HElectronicsLogo";
import { Hero } from "@/components/Hero";
import { Curriculum } from "@/components/Curriculum";
import { useUi } from "@/i18n/languageContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Electronics with Haktan — Basic Electronics" },
      {
        name: "description",
        content:
          "A technical learning platform for basic electronics with interactive lessons and a structured curriculum.",
      },
      {
        property: "og:title",
        content: "Electronics with Haktan — Basic Electronics",
      },
      {
        property: "og:description",
        content: "Interactive basic electronics lessons and a structured engineering curriculum.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),

  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <Curriculum />
      </main>
      <Footer />
    </div>
  );
}

function Footer() {
  const t = useUi();
  return (
    <footer className="bg-surface-2 border-t border-rule">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 py-6">
        <span className="flex items-center gap-2">
          <HElectronicsLogo size={20} title="" glow={false} />
          <span className="value text-[13px] font-semibold">
            Electronics with <span className="text-signal">Haktan</span>
          </span>
        </span>
        <span className="label">{t.footerTrack}</span>
      </div>
    </footer>
  );
}
