"use client";

import { useEffect, useState } from "react";

const NEWS = ["Try Growth free for 7 days, no card needed", "Keep selling when the internet drops", "See every sale on your phone as it happens"];

export function WhatsNew() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % NEWS.length), 3500);
    return () => window.clearInterval(t);
  }, []);
  return (
    <p key={i} className="min-h-[3em] animate-[rise_420ms_ease-out] text-center text-[15px] font-medium text-white/80">
      {NEWS[i]}
    </p>
  );
}
