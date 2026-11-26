"use client";

import * as React from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

type Tag = "h1" | "h2" | "h3" | "p" | "span" | "div";

/*
 * IMPORTANT: each reveal observes its STATIC wrapper (not the moving word).
 * A word that starts translated out of an overflow-hidden mask is fully clipped,
 * so an IntersectionObserver on the word itself would never fire.
 */

/**
 * Masked word reveal: each word rises out of an overflow-hidden slot.
 * The full string stays available as the accessible name (words are aria-hidden),
 * so screen readers and SEO see normal text. Plays once when scrolled into view.
 */
export function SplitReveal({
  text,
  as = "h2",
  className,
  wordClassName,
  delay = 0,
  stagger = 0.06,
  amount = 0.5,
  immediate = false,
}: {
  text: string;
  as?: Tag;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
  amount?: number;
  immediate?: boolean;
}) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount });
  const show = immediate || seen;
  const Comp = as as React.ElementType;
  const lines = text.split("\n");
  let i = 0;
  return (
    <Comp ref={ref} className={className}>
      <span className="sr-only">{text.replace(/\n/g, " ")}</span>
      {lines.map((line, li) => {
        const words = line.split(" ");
        return (
          <span key={li} className="block" aria-hidden="true">
            {words.map((word, wi) => {
              const idx = i++;
              return (
                <span key={`${li}-${wi}`} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
                  <motion.span
                    className={cn("inline-block will-change-transform", wordClassName)}
                    initial={reduce ? false : { y: "115%", rotate: 3 }}
                    animate={reduce || show ? { y: 0, rotate: 0 } : { y: "115%", rotate: 3 }}
                    transition={{ duration: 0.95, ease: EASE, delay: delay + idx * stagger }}
                  >
                    {word}
                    {wi < words.length - 1 ? "\u00A0" : ""}
                  </motion.span>
                </span>
              );
            })}
          </span>
        );
      })}
    </Comp>
  );
}

/** Character-level reveal for short, huge display words. */
export function CharReveal({
  text,
  className,
  delay = 0,
  stagger = 0.045,
  immediate = false,
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  immediate?: boolean;
}) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.3 });
  const show = immediate || seen;
  return (
    <span ref={ref} className={cn("inline-block", className)}>
      <span className="sr-only">{text}</span>
      {[...text].map((ch, i) => (
        <span key={i} aria-hidden="true" className="inline-block overflow-hidden pb-[0.08em] align-bottom leading-[0.95]">
          <motion.span
            className="inline-block will-change-transform"
            initial={reduce ? false : { y: "105%", opacity: 0 }}
            animate={reduce || show ? { y: 0, opacity: 1 } : { y: "105%", opacity: 0 }}
            transition={{ duration: 0.9, ease: EASE, delay: delay + i * stagger }}
          >
            {ch === " " ? "\u00A0" : ch}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Single masked line/segment reveal for hand-composed headlines (mixed colours, italics). */
export function MaskLine({ children, delay = 0, className, immediate = true }: { children: React.ReactNode; delay?: number; className?: string; immediate?: boolean }) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.3 });
  const show = immediate || seen;
  return (
    <span ref={ref} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
      <motion.span
        className={cn("inline-block will-change-transform", className)}
        initial={reduce ? false : { y: "115%" }}
        animate={reduce || show ? { y: 0 } : { y: "115%" }}
        transition={{ duration: 1, ease: EASE, delay }}
      >
        {children}
      </motion.span>
    </span>
  );
}
