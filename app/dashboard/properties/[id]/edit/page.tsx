"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PropertyForm } from "@/components/dashboard/property-form";
import { HydrationGate, PageHeader } from "@/components/crm/gate";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { useInventory } from "@/lib/inventory";

export default function EditPropertyPage() {
  return (
    <HydrationGate>
      <title>Edit property | ListEasy BD Desk</title>
      <Edit />
    </HydrationGate>
  );
}

function Edit() {
  const { id } = useParams<{ id: string }>();
  const { byId } = useInventory();
  const property = byId(id);
  if (!property) {
    return (
      <EmptyState title="Property not found" description="It may have been removed from this browser’s demo data." action={<Button asChild variant="outline"><Link href="/dashboard/properties">Back to properties</Link></Button>} />
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Inventory" title="Edit property" />
      <div className="max-w-3xl">
        <PropertyForm
          key={property.id}
          mode="edit"
          propertyId={property.id}
          defaultValues={{
            title: property.title,
            type: property.type,
            purpose: property.purpose,
            status: property.status,
            price: property.price,
            area: property.location.areaSlug,
            address: property.location.address,
            bedrooms: property.bedrooms,
            bathrooms: property.bathrooms,
            areaSqft: property.areaSqft,
            agentId: property.agentId,
            amenities: property.amenities.join(", "),
            description: property.description,
            featured: property.featured,
            images: property.images.join("\n"),
          }}
        />
      </div>
    </div>
  );
}
