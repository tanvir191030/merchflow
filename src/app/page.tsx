import { InsightsShowcase } from '@/components/landing/insights-showcase';
import { LandingFooter } from '@/components/landing/landing-footer';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { LoomHero } from '@/components/landing/loom-hero';
import { TaTimelineShowcase } from '@/components/landing/ta-timeline-showcase';
import { TextileBento } from '@/components/landing/textile-bento';

function HatchBand() {
  return (
    <div aria-hidden="true" className="border-y border-border">
      <div className="mf-hatch-divider mx-auto h-11 max-w-[1280px] border-x border-border" />
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <LandingNavbar />
      <main>
        <LoomHero />
        <HatchBand />
        <TaTimelineShowcase />
        <HatchBand />
        <TextileBento />
        <HatchBand />
        <InsightsShowcase />
        <HatchBand />
      </main>
      <LandingFooter />
    </div>
  );
}
