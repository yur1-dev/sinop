"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** A thin line that starts the moment a link is tapped, so the app never looks like it ignored you. */
function Bar() {
  const path = usePathname();
  const query = useSearchParams().toString();
  const [on, setOn] = useState(false);

  useEffect(() => setOn(false), [path, query]);
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download") || e.metaKey || e.ctrlKey) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname + url.search === location.pathname + location.search) return;
      if (url.pathname.endsWith("/export")) return;
      setOn(true);
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, []);
  useEffect(() => {
    if (!on) return;
    const t = window.setTimeout(() => setOn(false), 12_000);
    return () => window.clearTimeout(t);
  }, [on]);

  return on ? <div aria-hidden className="top-progress" /> : null;
}

export function TopProgress() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}
