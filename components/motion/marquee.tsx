import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Infinite kinetic band. Pure CSS (no JS per frame), pauses on hover/focus,
 * and stops entirely under prefers-reduced-motion. Content is duplicated for a
 * seamless loop; the duplicate is aria-hidden.
 */
export function Marquee({ items, className, reverse = false, speed = 48 }: { items: React.ReactNode[]; className?: string; reverse?: boolean; speed?: number }) {
  const track = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-10 pr-10 sm:gap-16 sm:pr-16" aria-hidden={hidden || undefined}>
      {items.map((it, i) => (
        <li key={i} className="shrink-0">{it}</li>
      ))}
    </ul>
  );
  return (
    <div className={cn("marquee group relative flex overflow-hidden", className)} style={{ ["--marquee-duration" as string]: `${speed}s` }}>
      <div className={cn("marquee-track flex shrink-0", reverse && "marquee-reverse")}>
        {track(false)}
        {track(true)}
      </div>
    </div>
  );
}
