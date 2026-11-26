import type { Metadata } from "next";


import { propertyService } from "@/services/property.service";
import { PropertyDetailView } from "@/components/property/property-detail-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const property = await propertyService.getBySlug(slug);

  if (!property) {
    return { title: "Property", robots: { index: false } };
  }

  return {
    title: property.title,
    description: property.description,
    openGraph: {
      title: property.title,
      description: property.description,
      images: property.images,
    },
  };
}

export async function generateStaticParams() {
  const all = await propertyService.list();
  return all.map((p) => ({ slug: p.slug }));
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const property = await propertyService.getBySlug(slug);

  // Listings created in the dashboard live in the browser store, so an unknown
  // slug is resolved client-side (and shows a clear "no longer listed" state).
  if (!property) return <PropertyDetailView slug={slug} />;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.title,
    description: property.description,
    url: `https://listeasy.example.com/properties/${property.slug}`,
    image: property.images,
    datePosted: property.listedAt,
    address: {
      "@type": "PostalAddress",
      streetAddress: property.location.address,
      addressLocality: property.location.area,
      addressCountry: "BD",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: property.location.lat,
      longitude: property.location.lng,
    },
    numberOfRooms: property.bedrooms,
    numberOfBathroomsTotal: property.bathrooms,
    floorSize: { "@type": "QuantitativeValue", value: property.areaSqft, unitCode: "FTK" },
    offers: {
      "@type": "Offer",
      price: property.price,
      priceCurrency: "BDT",
      availability: property.status === "Available" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      businessFunction:
        property.purpose === "Rent" ? "http://purl.org/goodrelations/v1#LeaseOut" : "http://purl.org/goodrelations/v1#Sell",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PropertyDetailView slug={slug} seed={property} />
    </>
  );
}
