import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { OhmsLaw } from "@/components/tools/OhmsLaw";
import { ResistorCalculator } from "@/components/tools/ResistorCalculator";
import { VoltageDivider } from "@/components/tools/VoltageDivider";
import { useUi } from "@/i18n/languageContext";

export const Route = createFileRoute("/calculators")({
  component: Calculators,
});

function Calculators() {
  const t = useUi();

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="border-b border-rule">
        <div className="mx-auto max-w-[1360px] px-5 py-12">
          <div className="border-b border-rule pb-4">
            <p className="label">{t.toolsSection}</p>
            <h1 className="mt-1 text-[26px] font-semibold tracking-tight">{t.toolsTitle}</h1>
            <p className="mt-2 max-w-[70ch] text-[14px] text-muted-foreground">{t.toolsLead}</p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <VoltageDivider />
            <ResistorCalculator />
            <OhmsLaw />
          </div>
        </div>
      </main>
    </div>
  );
}
