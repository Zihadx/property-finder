"use client";

import * as React from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Oversized decorative word that sits BEHIND foreground content and drifts
 * with scroll. Purely atmospheric: aria-hidden, pointer-events none, clipped
 * by its section. `tone` picks a white→soft-gray gradient for dark scenes or
 * an ink→stone one for light scenes.
 */
export function GhostWord({
  text,
  tone = "dark",
  drift = 12,
  outline = false,
  className,
}: {
  text: string;
  tone?: "dark" | "light";
  /** % of its own width to travel across the section as you scroll. */
  drift?: number;
  outline?: boolean;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], [`${-drift / 2}%`, `${drift / 2}%`]);

  const fill =
    tone === "dark"
      ? "bg-linear-to-b from-white/90 via-white/35 to-transparent"
      : "bg-linear-to-b from-foreground/80 via-foreground/20 to-transparent";

  return (
    <div ref={ref} aria-hidden="true" className={cn("pointer-events-none absolute select-none whitespace-nowrap", className)}>
      <motion.span
        style={reduce ? undefined : { x }}
        className={cn(
          "block font-display font-light uppercase leading-[0.8] tracking-[-0.06em]",
          outline ? (tone === "dark" ? "text-outline-light text-transparent" : "text-outline-dark text-transparent") : cn("bg-clip-text text-transparent", fill),
        )}
      >
        {text}
      </motion.span>
    </div>
  );
}
