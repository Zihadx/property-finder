"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { nanoid } from "@reduxjs/toolkit";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { propertyFormSchema, type PropertyFormValues } from "@/lib/schemas";
import { propertyTypes, areaOptions } from "@/lib/filter-options";
import { agents } from "@/data/agents";
import { areas } from "@/data/areas";
import { useAppDispatch } from "@/redux/hooks";
import { createProperty, updateProperty } from "@/redux/slices/inventorySlice";
import { useInventory } from "@/lib/inventory";
import type { Property, PropertyStatus, PropertyType } from "@/types/property";

const ALLOWED_IMAGE_HOSTS = ["images.unsplash.com", "picsum.photos"];
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85";

function parseImages(raw: string | undefined): { urls: string[]; error?: string } {
  const urls = (raw ?? "").split(/\r?\n|,/).map((x) => x.trim()).filter(Boolean);
  for (const u of urls) {
    try {
      const url = new URL(u);
      if (url.protocol !== "https:" || !ALLOWED_IMAGE_HOSTS.includes(url.hostname)) {
        return { urls, error: `Use https image links from ${ALLOWED_IMAGE_HOSTS.join(" or ")} (others aren’t configured for optimisation).` };
      }
    } catch {
      return { urls, error: `“${u.slice(0, 40)}” is not a valid URL.` };
    }
  }
  return { urls };
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

export function PropertyForm({
  mode,
  defaultValues,
  propertyId,
}: {
  mode: "create" | "edit";
  defaultValues?: Partial<PropertyFormValues>;
  propertyId?: string;
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { all } = useInventory();
  const [imageError, setImageError] = React.useState<string | undefined>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PropertyFormValues>({
    resolver: zodResolver(propertyFormSchema),
    defaultValues: {
      purpose: "Sale",
      status: "Available",
      bedrooms: 0,
      bathrooms: 0,
      ...defaultValues,
    },
  });

  async function onSubmit(values: PropertyFormValues) {
    const parsed = parseImages(values.images);
    if (parsed.error) {
      setImageError(parsed.error);
      return;
    }
    setImageError(undefined);
    const area = areas.find((x) => x.slug === values.area);
    const sameArea = all.filter((p) => p.location.areaSlug === values.area);
    const lat = sameArea.length ? sameArea.reduce((s, p) => s + p.location.lat, 0) / sameArea.length : 23.8103;
    const lng = sameArea.length ? sameArea.reduce((s, p) => s + p.location.lng, 0) / sameArea.length : 90.4125;
    const amenities = (values.amenities ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    const common = {
      title: values.title,
      type: values.type as PropertyType,
      purpose: values.purpose,
      status: values.status as PropertyStatus,
      featured: Boolean(values.featured),
      price: values.price,
      bedrooms: values.bedrooms,
      bathrooms: values.bathrooms,
      areaSqft: values.areaSqft,
      agentId: values.agentId,
      amenities,
      description: values.description,
    };
    const location = { area: area?.name ?? values.area, areaSlug: values.area, address: values.address, lat, lng };

    if (mode === "edit" && propertyId) {
      const existing = all.find((p) => p.id === propertyId);
      dispatch(
        updateProperty({
          id: propertyId,
          patch: { ...common, location: { ...(existing?.location ?? location), ...location, lat: existing?.location.lat ?? lat, lng: existing?.location.lng ?? lng }, ...(parsed.urls.length ? { images: parsed.urls } : {}) },
        }),
      );
      toast.success("Property updated", { description: `“${values.title}” — changes are live on the public site.` });
    } else {
      let slug = slugify(values.title) || `listing-${nanoid(5).toLowerCase()}`;
      if (all.some((p) => p.slug === slug)) slug = `${slug}-${nanoid(4).toLowerCase()}`;
      const property: Property = {
        ...common,
        id: `prp-${nanoid(6)}`,
        slug,
        location,
        parking: 0,
        images: parsed.urls.length ? parsed.urls : [FALLBACK_IMAGE],
        listedAt: new Date().toISOString().slice(0, 10),
        views: 0,
        inquiries: 0,
      };
      dispatch(createProperty(property));
      toast.success("Property created", { description: `“${values.title}” is now in your inventory and on the public site.` });
    }
    router.push("/dashboard/properties");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <p className="font-display text-base text-foreground">Basic information</p>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Title" error={errors.title?.message} className="sm:col-span-2">
            <Input placeholder="e.g. Riverview Residency, Gulshan 2" {...register("title")} />
          </Field>
          <Field label="Property type" error={errors.type?.message}>
            <Select {...register("type")} defaultValue="">
              <option value="" disabled>
                Select type
              </option>
              {propertyTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Purpose" error={errors.purpose?.message}>
            <Select {...register("purpose")}>
              <option value="Sale">For Sale</option>
              <option value="Rent">For Rent</option>
            </Select>
          </Field>
          <Field label="Status" error={errors.status?.message}>
            <Select {...register("status")}>
              <option value="Available">Available</option>
              <option value="Under Offer">Under Offer</option>
              <option value="Sold">Sold</option>
              <option value="Rented">Rented</option>
            </Select>
          </Field>
          <Field label="Price (BDT)" error={errors.price?.message}>
            <Input type="number" placeholder="8500000" {...register("price", { valueAsNumber: true })} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <p className="font-display text-base text-foreground">Location</p>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Area" error={errors.area?.message}>
            <Select {...register("area")} defaultValue="">
              <option value="" disabled>
                Select area
              </option>
              {areaOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Full address" error={errors.address?.message}>
            <Input placeholder="Road 90, Gulshan 2, Dhaka" {...register("address")} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <p className="font-display text-base text-foreground">Specs &amp; amenities</p>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Bedrooms" error={errors.bedrooms?.message}>
            <Input type="number" min={0} {...register("bedrooms", { valueAsNumber: true })} />
          </Field>
          <Field label="Bathrooms" error={errors.bathrooms?.message}>
            <Input type="number" min={0} {...register("bathrooms", { valueAsNumber: true })} />
          </Field>
          <Field label="Area (sqft)" error={errors.areaSqft?.message}>
            <Input type="number" placeholder="1500" {...register("areaSqft", { valueAsNumber: true })} />
          </Field>
          <Field label="Amenities (comma-separated)" className="sm:col-span-3">
            <Input placeholder="Lift, Generator Backup, 24/7 Security" {...register("amenities")} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <p className="font-display text-base text-foreground">Photos</p>
        </CardHeader>
        <CardContent>
          <Field label="Image links (one per line, first is the cover)" error={imageError}>
            <textarea
              rows={4}
              placeholder="https://images.unsplash.com/photo-…"
              className="w-full rounded-[var(--radius-sm)] border border-border-strong bg-surface px-3.5 py-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:border-accent"
              {...register("images")}
            />
          </Field>
          <p className="mt-2 text-xs text-muted-foreground">No file storage is connected in this demo, so photos are managed by link. See docs/05-BACKEND-INTEGRATION.md for the upload hook.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <p className="font-display text-base text-foreground">Description &amp; assignment</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field label="Description" error={errors.description?.message}>
            <textarea
              rows={4}
              placeholder="Describe the property, finishes, and what makes it stand out…"
              className="w-full rounded-[var(--radius-sm)] border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:border-accent"
              {...register("description")}
            />
          </Field>
          <Field label="Assigned agent" error={errors.agentId?.message}>
            <Select {...register("agentId")} defaultValue="">
              <option value="" disabled>
                Select agent
              </option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-center gap-2.5 text-sm text-foreground">
            <input type="checkbox" className="h-4 w-4 rounded border-border-strong accent-accent" {...register("featured")} />
            Feature this property on the homepage
          </label>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.push("/dashboard/properties")}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isSubmitting ? "Saving…" : mode === "create" ? "Create Property" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={className}>
      <span className="ledger-label mb-2 block">{label}</span>
      {children}
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </label>
  );
}
