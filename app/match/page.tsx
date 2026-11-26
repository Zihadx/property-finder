import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { MatchWizard } from "@/components/match/match-wizard";
import { GhostWord } from "@/components/motion/ghost-word";

export const metadata: Metadata = {
  title: "Find your match — a shortlist built from your brief",
  description: "Answer five quick questions about goal, property type, area, budget and timing. Get a ranked shortlist that explains exactly why each property fits — and what it trades off.",
  openGraph: { title: "Find your match | ListEasy BD", description: "A ranked, explained shortlist built from your brief." },
};

export default function MatchPage() {
  return (
    <>
      <SiteHeader />
      <main className="relative overflow-hidden bg-background">
        <GhostWord text="Match" tone="light" drift={14} className="-top-6 left-[-2%] text-[34vw] opacity-[0.16] sm:-top-10 sm:text-[26vw]" />
        <div className="relative mx-auto max-w-[1400px] px-6 pb-24 pt-14 sm:px-8 lg:px-12 lg:pt-20">
          <h1 className="ledger-label mb-8 text-center">Buyer match · 2 minutes</h1>
          <MatchWizard />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
