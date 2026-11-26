import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Hero } from "@/components/marketing/hero";
import { FeaturedProperties } from "@/components/marketing/featured-properties";
import { PopularAreas } from "@/components/marketing/popular-areas";
import { PropertyCategories } from "@/components/marketing/property-categories";
import { ShortlistPreview } from "@/components/marketing/shortlist-preview";
import { NewListings } from "@/components/marketing/new-listings";
import { CustomerStories } from "@/components/marketing/customer-stories";
import { OwnerConversion } from "@/components/marketing/owner-conversion";
import { FinalCta } from "@/components/marketing/final-cta";
import { ManifestoScene, MatchBand, AreaMarquee, NumbersScene } from "@/components/marketing/kinetic-scenes";

/**
 * Story order: promise (Hero) → why we're different (Manifesto) → proof you can
 * browse (Featured) → the differentiator (Match) → places → categories →
 * shortlist → fresh listings → the catalogue counted → illustrative scenarios →
 * for agencies → close. Dark scenes alternate with light ones.
 */
export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <ManifestoScene />
        <FeaturedProperties />
        <MatchBand />
        <AreaMarquee />
        <PopularAreas />
        <PropertyCategories />
        <ShortlistPreview />
        <NewListings />
        <NumbersScene />
        <CustomerStories />
        <OwnerConversion />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
