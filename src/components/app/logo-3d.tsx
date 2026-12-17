"use client";

import { useRef } from "react";

/** The Sinop mark as a solid 3D block: stacked slices for thickness, the dot floating in front. Tilts toward your finger. */
export function Logo3D({ size = 132 }: { size?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const tilt = (x: number, y: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--tx", `${Math.max(-1, Math.min(1, (x - r.left - r.width / 2) / r.width)) * 24}deg`);
    el.style.setProperty("--ty", `${Math.max(-1, Math.min(1, (r.top + r.height / 2 - y) / r.height)) * 18}deg`);
  };
  const rest = () => {
    ref.current?.style.removeProperty("--tx");
    ref.current?.style.removeProperty("--ty");
  };
  const depth = 16;

  return (
    <div ref={ref} className="logo3d" style={{ width: size, height: size }} onPointerMove={(e) => tilt(e.clientX, e.clientY)} onPointerLeave={rest} onPointerUp={rest} role="img" aria-label="Sinop logo">
      <span className="logo3d-shadow" />
      <div className="logo3d-tilt">
        <div className="logo3d-spin">
          {Array.from({ length: depth }, (_, i) => (
            <span key={i} className="logo3d-slice" style={{ transform: `translateZ(${i - depth}px)`, background: `hsl(166 50% ${20 + i * 2.6}%)` }} />
          ))}
          <svg className="logo3d-face" viewBox="0 0 512 512">
            <defs>
              <linearGradient id="l3f" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="1" stopColor="#cfece3" />
              </linearGradient>
            </defs>
            <rect width="512" height="512" rx="116" fill="url(#l3f)" />
            <circle cx="242" cy="270" r="118" fill="none" stroke="#0E1116" strokeWidth="58" />
          </svg>
          <span className="logo3d-dot" />
        </div>
      </div>
    </div>
  );
}
