"use client";

import { useRef } from "react";

/** The Sinop mark as a solid 3D block: stacked slices for thickness, a see-through donut hole, the dot floating in front. Tilts toward your finger. */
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
  // Centre of the donut on the 512 artboard; inside 100 is open air, out to 146 is the black ring.
  const at = "47.27% 52.73%";
  const hole = (size * 100) / 512;
  const ring = (size * 114) / 512;
  const mask = `radial-gradient(circle at ${at}, transparent ${hole}px, #000 ${hole + 0.6}px)`;
  const cut = { maskImage: mask, WebkitMaskImage: mask };

  return (
    <div ref={ref} className="logo3d" style={{ width: size, height: size }} onPointerMove={(e) => tilt(e.clientX, e.clientY)} onPointerLeave={rest} onPointerUp={rest} role="img" aria-label="Sinop logo">
      <span className="logo3d-glow" />
      <span className="logo3d-shadow" />
      <div className="logo3d-tilt">
        <div className="logo3d-spin">
          {Array.from({ length: depth }, (_, i) => (
            <span
              key={i}
              className="logo3d-slice"
              style={{
                ...cut,
                transform: `translateZ(${i - depth}px)`,
                background: `radial-gradient(circle at ${at}, #0f4a3d ${ring}px, transparent ${ring + 0.6}px), hsl(166 52% ${22 + i * 2.6}%)`,
              }}
            />
          ))}
          <svg className="logo3d-face" viewBox="0 0 512 512" style={cut}>
            <defs>
              <linearGradient id="l3f" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="1" stopColor="#cfece3" />
              </linearGradient>
              <linearGradient id="l3r" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#3a424d" />
                <stop offset="0.45" stopColor="#0E1116" />
                <stop offset="1" stopColor="#000000" />
              </linearGradient>
              <linearGradient id="l3s" x1="0" y1="0" x2="0.7" y2="1">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
                <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <rect width="512" height="512" rx="116" fill="url(#l3f)" />
            <circle cx="242" cy="270" r="123" fill="none" stroke="url(#l3r)" strokeWidth="46" />
            <circle cx="242" cy="270" r="133" fill="none" stroke="url(#l3s)" strokeWidth="6" />
            <rect x="6" y="6" width="500" height="500" rx="110" fill="none" stroke="url(#l3s)" strokeWidth="10" />
          </svg>
          <span className="logo3d-dot" />
        </div>
      </div>
    </div>
  );
}
