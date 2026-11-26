import type { Metadata } from "next";
import * as React from "react";


import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/demo-auth";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { DashboardTopbar } from "@/components/dashboard/dashboard-topbar";

export const metadata: Metadata = {
  title: { default: "Desk", template: "%s | ListEasy BD Desk" },
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Defence in depth: proxy.ts already redirects, but never trust a single layer.
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) redirect("/login?next=/dashboard");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DashboardSidebar />

      <div className="min-w-0 transition-[padding] duration-300 lg:pl-(--sidebar-w,280px)">
        <DashboardTopbar />

        <main className="min-h-[calc(100vh-64px)] px-5 py-7 sm:px-7 lg:px-10 lg:py-9">
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
