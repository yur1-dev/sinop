"use client";

import { useEffect, useState } from "react";
import { peso } from "@/lib/money";

/** A peso amount that rolls up to its value. The real number is what's rendered first, so nothing is ever wrong or blank. */
export function CountUp({ centavos }: { centavos: number }) {
  const [v, setV] = useState(centavos);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(centavos);
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 800);
      setV(Math.round(centavos * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [centavos]);
  return <>{peso(v)}</>;
}
