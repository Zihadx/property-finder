"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/customer/saved", label: "Saved Properties" },
  { href: "/customer/requests", label: "My requests" },
  { href: "/compare", label: "Compare" },
  { href: "/customer/profile", label: "Profile" },
];

export function CustomerTabs() {
  const pathname = usePathname();

  return (
    <div className="mt-8 flex gap-1 overflow-x-auto border-b border-border" role="navigation" aria-label="Account sections">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "shrink-0 border-b-2 px-4 py-2.5 text-sm transition-colors",
              active ? "border-accent text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
