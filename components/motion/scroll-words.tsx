"use client";

import * as React from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Manifesto text whose words light up from soft gray to white as the section
 * scrolls through the viewport. Linked to scroll position (not scroll-jacked):
 * the page scrolls normally.
 */
export function ScrollWords({ text, className, emphasis = [] }: { text: string; className?: string; emphasis?: string[] }) {
  const ref = React.useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      {words.map((w, i) => (
        <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} reduce={Boolean(reduce)} strong={emphasis.includes(w.replace(/[.,]/g, ""))}>
          {w}
        </Word>
      ))}
    </p>
  );
}

function Word({ children, progress, range, reduce, strong }: { children: string; progress: MotionValue<number>; range: [number, number]; reduce: boolean; strong: boolean }) {
  const opacity = useTransform(progress, range, [0.26, 1]);
  return (
    <span aria-hidden="true" className="inline-block">
      <motion.span style={reduce ? undefined : { opacity }} className={cn("inline-block", strong && "italic text-accent")}>
        {children}
      </motion.span>
      {"\u00A0"}
    </span>
  );
}
