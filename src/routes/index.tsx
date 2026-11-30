import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { HElectronicsLogo } from "@/components/HElectronicsLogo";
import { Hero } from "@/components/Hero";
import { Curriculum } from "@/components/Curriculum";
import { ResistorCalculator } from "@/components/tools/ResistorCalculator";
import { OhmsLaw } from "@/components/tools/OhmsLaw";
import { useUi } from "@/i18n/languageContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Electronics with Haktan — Basic Electronics" },
      {
        name: "description",
        content:
          "A technical learning platform for basic electronics: interactive voltage divider, resistor colour-code, Ohm's law simulation and complete lesson modules.",
      },
      {
        property: "og:title",
        content: "Electronics with Haktan — Basic Electronics",
      },
      {
        property: "og:description",
        content:
          "Interactive basic electronics reference: Ohm's law simulator, resistor calculators, voltage divider, and structured engineering curriculum.",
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
        <Tools />
      </main>
      <Footer />
    </div>
  );
}

function Tools() {
  const t = useUi();
  return (
    <section id="tools" className="border-b border-rule">
      <div className="mx-auto max-w-[1360px] px-5 py-12">
        <div className="border-b border-rule pb-4">
          <p className="label">{t.toolsSection}</p>
          <h2 className="mt-1 text-[26px] font-semibold tracking-tight">
            {t.toolsTitle}
          </h2>
          <p className="mt-2 max-w-[70ch] text-[14px] text-muted-foreground">
            {t.toolsLead}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <ResistorCalculator />
          <OhmsLaw />
        </div>
      </div>
    </section>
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
