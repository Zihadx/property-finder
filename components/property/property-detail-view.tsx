"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";

import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Badge } from "@/components/ui/badge";
import { PropertyGallery } from "@/components/property/property-gallery";
import { PropertyPrice } from "@/components/property/property-price";
import { PropertySpecs } from "@/components/property/property-specs";
import { PropertyAmenities } from "@/components/property/property-amenities";
import { PropertyActionsRow } from "@/components/property/property-actions-row";
import { AgentContactCard } from "@/components/property/agent-contact-card";
import { MobileActionBar } from "@/components/property/mobile-action-bar";
import { PropertyLocationMap } from "@/components/property/property-location-map";
import { SimilarProperties } from "@/components/property/similar-properties";
import { propertyStatusVariant } from "@/components/property/property-status";
import { EmiCalculator } from "@/components/property/emi-calculator";
import { MatchCard, InvestmentCard, TrustPanel } from "@/components/property/property-insights";
import { agents } from "@/data/agents";
import { useInventory } from "@/lib/inventory";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { recordView } from "@/redux/slices/engagementSlice";
import type { Property } from "@/types/property";

/**
 * The detail page body. The server page supplies the seed record (for SEO,
 * metadata and JSON-LD); here we swap in the live record — so price, status and
 * edits made in the dashboard are what the visitor sees, and listings created
 * in the dashboard resolve too.
 */
export function PropertyDetailView({ slug, seed }: { slug: string; seed?: Property }) {
  const { bySlug, properties, hydrated } = useInventory();
  const dispatch = useAppDispatch();
  const live = bySlug(slug);
  const property = hydrated ? live : seed;
  const archived = hydrated && !live;
  const id = property?.id;
  const seenFor = useAppSelector((s) => s.engagement.recentlyViewed[0]);

  React.useEffect(() => {
    if (hydrated && id && seenFor !== id) dispatch(recordView(id));
    // record once per mount of this property
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, id]);

  const similar = React.useMemo(
    () =>
      property
        ? properties
            .filter((p) => p.id !== property.id && p.status === "Available" && (p.location.areaSlug === property.location.areaSlug || p.type === property.type))
            .slice(0, 3)
        : [],
    [properties, property],
  );

  if (!property || archived) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto max-w-xl px-6 py-32 text-center">
          <p className="ledger-label mb-3">Listing unavailable</p>
          <h1 className="font-display text-4xl text-foreground">This property is no longer listed.</h1>
          <p className="mt-4 text-sm text-muted-foreground">It may have been archived by the agency. Explore what’s available now.</p>
          <Link href="/properties" className="mt-8 inline-block text-sm text-accent-strong hover:underline">Browse properties →</Link>
        </main>
        <SiteFooter />
      </>
    );
  }

  const agent = agents.find((a) => a.id === property.agentId);

  return (
    <>
      <SiteHeader />

      <main className="mx-auto w-full container px-4 pb-32 lg:pb-16">
        {/* Hero */}
        <section className="pt-8 sm:pt-10 lg:pt-12">
          <div className="border-b border-border/50 pb-4">
            <Link
              href="/properties"
              className="text-sm text-muted-foreground transition-colors duration-300 hover:text-foreground"
            >
              Properties
            </Link>
          </div>

          <div className="grid gap-8 py-8 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-12 lg:py-10">
            <div className="max-w-4xl">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <Badge
                  variant={propertyStatusVariant[property.status]}
                  className="rounded-none px-2.5 py-1 text-[11px] font-medium"
                >
                  {property.status}
                </Badge>

                {property.featured && (
                  <Badge
                    variant="accent"
                    className="rounded-none px-2.5 py-1 text-[11px] font-medium"
                  >
                    Featured
                  </Badge>
                )}

                <Badge
                  variant="outline"
                  className="rounded-none px-2.5 py-1 text-[11px] font-medium"
                >
                  {property.type}
                </Badge>
              </div>

              <h1 className="max-w-4xl font-display text-4xl font-normal leading-[0.94] tracking-[-0.045em] text-foreground sm:text-5xl lg:text-[4.25rem]">
                {property.title}
              </h1>

              <div className="mt-5 flex items-start gap-3 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-foreground/50" />
                <div>
                  <p className="text-foreground/80">
                    {property.location.address}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {property.location.area}, Dhaka
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:pb-1">
              <PropertyActionsRow
                propertyId={property.id}
                title={property.title}
              />
            </div>
          </div>
        </section>

        {/* Gallery */}
        <section>
          <PropertyGallery images={property.images} title={property.title} />
        </section>

        {/* Main content */}
        <section className="grid gap-12 pt-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16 lg:pt-14">
          {/* Left column */}
          <div className="min-w-0">
            <div className="border-b border-border/50 pb-10">
              <h2 className="mb-4 font-display text-lg tracking-[-0.02em] text-foreground">
                Overview
              </h2>
              <PropertyPrice
                price={property.price}
                purpose={property.purpose}
                size="lg"
              />
            </div>

            {property.status !== "Available" && (
              <div role="status" className="mt-8 border border-border bg-surface-muted p-4 text-sm text-foreground">
                This property is currently <strong className="font-medium">{property.status.toLowerCase()}</strong>. Browse similar listings below or ask your advisor about comparable options.
              </div>
            )}

            <div className="grid gap-4 pt-8 sm:grid-cols-2">
              <MatchCard property={property} />
              <InvestmentCard property={property} />
            </div>

            <div className="py-10">
              <h2 className="mb-7 font-display text-lg tracking-[-0.02em] text-foreground">
                Property details
              </h2>
              <PropertySpecs property={property} />
            </div>

            <section className="border-t border-border/50 py-10">
              <h2 className="max-w-xl font-display text-2xl leading-tight tracking-tight text-foreground sm:text-3xl">
                A considered address in{" "}
                <span className="text-muted-foreground">
                  {property.location.area}.
                </span>
              </h2>
              <p className="mt-6 max-w-2xl text-sm leading-7 text-muted-foreground">
                {property.description}
              </p>
            </section>

            <section className="border-t border-border/50 py-10">
              <h2 className="mb-7 font-display text-lg tracking-[-0.02em] text-foreground">
                Amenities & features
              </h2>
              <PropertyAmenities amenities={property.amenities} />
            </section>
            {agent && (
              <section className="border-t border-border/50 py-10">
                <h2 className="mb-7 font-display text-lg tracking-[-0.02em] text-foreground">
                  Estimate your payments
                </h2>
                <EmiCalculator
                  defaultPrice={property.price}
                  salesPhone={agent.phone}
                />
              </section>
            )}

            <section className="border-t border-border/50 py-10">
              <h2 className="mb-7 font-display text-lg tracking-[-0.02em] text-foreground">
                {property.location.area}
              </h2>
              <PropertyLocationMap
                lat={property.location.lat}
                lng={property.location.lng}
                address={property.location.address}
              />
            </section>
          </div>

          {/* Right column / contact */}
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              {agent && (
                <div className="overflow-hidden border border-border/70 bg-card">
                  <div className="flex items-center gap-4 p-5">
                    <div className="min-w-0">
                      <p className="text-xl text-muted-foreground">
                        Listed by:
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-border/60 p-5">
                    <AgentContactCard
                      agent={agent}
                      propertyId={property.id}
                      propertyTitle={property.title}
                    />
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-border/60 border-t border-border/60">
                    <div className="px-5 py-4">
                      <span className="block text-[11px] text-muted-foreground">
                        Experience
                      </span>
                      <span className="mt-1 block font-display text-lg text-foreground">
                        {agent.experienceYears}
                        <span className="ml-1 text-xs text-muted-foreground">
                          yrs
                        </span>
                      </span>
                    </div>

                    <div className="px-5 py-4">
                      <span className="block text-[11px] text-muted-foreground">
                        Responds in
                      </span>
                      <span className="mt-1 block text-sm text-foreground/80">
                        {agent.responseTime}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </section>

        <TrustPanel property={property} />

        {/* Similar properties */}
        <section className="pt-16 lg:pt-20">
          <div className="mb-8 flex items-end justify-between gap-4 border-b border-border/50 pb-4">
            <h2 className="font-display text-3xl tracking-[-0.03em] text-foreground sm:text-4xl">
              Similar residences
            </h2>
            <Link
              href="/properties"
              className="hidden items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors duration-300 hover:text-foreground sm:flex"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <SimilarProperties properties={similar} />
        </section>
      </main>

      {agent && (
        <MobileActionBar
          agent={agent}
          propertyId={property.id}
          propertyTitle={property.title}
        />
      )}

      <SiteFooter />
    </>
  );
}
