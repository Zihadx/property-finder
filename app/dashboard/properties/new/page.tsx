"use client";

import { PropertyForm } from "@/components/dashboard/property-form";
import { HydrationGate, PageHeader } from "@/components/crm/gate";

export default function NewPropertyPage() {
  return (
    <HydrationGate>
      <title>Add property | ListEasy BD Desk</title>
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow="Inventory" title="Add property" />
        <div className="max-w-3xl">
          <PropertyForm mode="create" />
        </div>
      </div>
    </HydrationGate>
  );
}
