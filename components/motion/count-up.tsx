"use client";

import * as React from "react";
import { animate, useInView, useReducedMotion } from "motion/react";
import { useMounted } from "@/lib/use-mounted";

/** Counts from 0 to `value` once, when visible. Shows the final value immediately for reduced motion. */
export function CountUp({ value, className, suffix = "" }: { value: number; className?: string; suffix?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const mounted = useMounted(); // false during SSR + hydration, so the first client render matches the server
  const [shown, setShown] = React.useState(0);

  React.useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, value, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [inView, value, reduce]);

  return (
    <span ref={ref} className={className}>
      {mounted && reduce ? value : shown}
      {suffix}
    </span>
  );
}
