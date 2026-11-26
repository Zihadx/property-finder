import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Suspense } from "react";
import Link from "next/link";
import { PropertyExplorer } from "@/components/property/property-explorer";
import { GhostWord } from "@/components/motion/ghost-word";
import { RevealHeading } from "@/components/marketing/reveal-heading";

export const metadata: Metadata = {
  title: "Properties for Sale & Rent in Dhaka",
  description:
    "Browse apartments, plots, and commercial spaces across Gulshan, Banani, Dhanmondi, Uttara, and more.",
};

type SearchParams = Record<string, string | string[] | undefined>;

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // Awaiting keeps this route dynamic so the first HTML already holds filtered results.
  await searchParams;

  return (
    <>
      <SiteHeader />

      <main className="min-h-screen bg-background">
        {/* Page intro */}
        <section className="relative overflow-hidden border-b border-border/60">
          <GhostWord text="Addresses" tone="light" drift={10} className="-bottom-[0.18em] right-[-2%] text-[24vw] opacity-[0.14]" />
          <div className="relative mx-auto max-w-[1600px] px-6 pb-14 pt-12 sm:px-8 lg:px-12 lg:pb-16 lg:pt-16">
            <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
              <div className="max-w-3xl">
              
                <RevealHeading
                  eyebrow="Explore our properties"
                  titleLead="Exceptional places."
                  titleMuted="Considered carefully."
                />

                <p className="mt-6 max-w-xl text-sm leading-7 text-muted-foreground">
                  Explore a curated selection of residences, land and commercial
                  properties across Dhaka&apos;s most distinguished addresses.
                </p>
              </div>

              <Link href="/match" className="hidden shrink-0 items-center gap-2 border border-border-strong px-5 py-3 text-sm text-foreground transition-colors hover:bg-foreground hover:text-background lg:inline-flex">
                Not sure? Find my match →
              </Link>
            </div>
          </div>
        </section>

        {/* Discovery area */}
        <div className="mx-auto max-w-[1600px] px-6 py-10 sm:px-8 lg:px-12 lg:py-14">
          <Suspense fallback={<div className="min-h-[40vh]" aria-busy="true" />}>
            <PropertyExplorer />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
