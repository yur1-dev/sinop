"use client";

// Sinop charts. Rules (from the dataviz method):
// thin marks, 2px lines, 10% area wash, hairline solid grid, 4px rounded bar ends,
// 2px surface gaps between stacked segments, hover tooltip on every chart,
// legend for >= 2 series, text in text tokens (never series color), fixed series order.

import { useMemo, useState } from "react";
import { peso, pesoCompact } from "@/lib/money";

type Theme = "light" | "dark";

const T = {
  light: {
    series: ["var(--color-series-1)", "var(--color-series-2)", "var(--color-series-3)"],
    grid: "#eef1ef",
    text: "text-muted",
    strong: "text-ink",
    tip: "bg-ink text-on-ink",
    surface: "#ffffff",
  },
  dark: {
    series: ["var(--color-series-1-dark)", "var(--color-series-2-dark)", "var(--color-series-3-dark)"],
    grid: "rgba(255,255,255,0.07)",
    text: "text-white/50",
    strong: "text-white",
    tip: "bg-paper text-ink",
    surface: "#11161d",
  },
} as const;

function niceMax(v: number) {
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * pow;
}

/* ---------------- Area (single series over time) ---------------- */

export function AreaChart({
  data,
  theme = "light",
  height = 220,
  label,
}: {
  data: readonly (readonly [string, number])[];
  theme?: Theme;
  height?: number;
  label: string;
}) {
  const t = T[theme];
  const [hover, setHover] = useState<number | null>(null);
  const max = useMemo(() => niceMax(Math.max(...data.map((d) => d[1])) * 1.05), [data]);
  const W = 600;
  const H = 200;
  const pts = data.map((d, i) => [(i / (data.length - 1)) * W, H - (d[1] / max) * H] as const);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  const ticks = [0, 0.5, 1].map((f) => f * max);
  const color = t.series[0];
  const last = data.length - 1;
  const hi = hover ?? last;

  return (
    <figure className="m-0">
      <figcaption className="sr-only">{label}</figcaption>
      <div className="flex gap-2">
        {/* y axis */}
        <div className={`tnum relative w-10 shrink-0 text-right text-[11px] ${t.text}`} style={{ height }}>
          {ticks.map((v) => (
            <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - v / max) * 100}%` }}>
              {pesoCompact(v)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" style={{ height }}>
          {ticks.map((v) => (
            <div key={v} className="absolute inset-x-0 h-px" style={{ top: `${(1 - v / max) * 100}%`, background: t.grid }} />
          ))}
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <path d={area} fill={color} opacity={0.1} />
            <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {/* crosshair + marker */}
          <div className="pointer-events-none absolute inset-y-0 w-px" style={{ left: `${(hi / last) * 100}%`, background: hover === null ? "transparent" : t.grid }} />
          <div
            className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ left: `${(hi / last) * 100}%`, top: `${(pts[hi][1] / H) * 100}%`, background: color, boxShadow: `0 0 0 2px ${t.surface}` }}
          />
          <div
            className={`pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12px] shadow-lg ${t.tip}`}
            style={{
              left: `clamp(48px, ${(hi / last) * 100}%, calc(100% - 48px))`,
              top: `calc(${(pts[hi][1] / H) * 100}% - 46px)`,
            }}
          >
            <span className="opacity-70">{data[hi][0]}</span> <b className="tnum">{peso(data[hi][1], { decimals: false })}</b>
            {hover === null && <span className="opacity-70"> · so far</span>}
          </div>
          {/* hit area */}
          <div
            className="absolute inset-0 cursor-crosshair touch-none"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setHover(Math.round(((e.clientX - r.left) / r.width) * last));
            }}
            onPointerLeave={() => setHover(null)}
          />
        </div>
      </div>
      <div className={`tnum ml-12 mt-2 flex justify-between text-[11px] ${t.text}`}>
        {data.map((d, i) => (
          <span key={d[0]} className={i % 2 ? "hidden sm:inline" : ""}>
            {d[0]}
          </span>
        ))}
      </div>
    </figure>
  );
}

/* ---------------- Horizontal bar list (single series ranking) ---------------- */

export function BarList({
  rows,
  theme = "light",
  label,
}: {
  rows: { name: string; value: number; sub?: string }[];
  theme?: Theme;
  label: string;
}) {
  const t = T[theme];
  const max = Math.max(...rows.map((r) => r.value));
  const [hover, setHover] = useState<number | null>(null);
  return (
    <figure className="m-0">
      <figcaption className="sr-only">{label}</figcaption>
      <ul className="space-y-3">
        {rows.map((r, i) => (
          <li
            key={r.name}
            className="relative"
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
          >
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className={`truncate font-medium ${t.strong}`}>{r.name}</span>
              <span className={`tnum shrink-0 font-semibold ${t.strong}`}>{peso(r.value, { decimals: false })}</span>
            </div>
            <div className="mt-1.5 h-2.5 w-full">
              <div
                className="h-full rounded-r-[4px] transition-opacity"
                style={{ width: `${(r.value / max) * 100}%`, background: t.series[0], opacity: hover === null || hover === i ? 1 : 0.45 }}
              />
            </div>
            {hover === i && r.sub && (
              <div className={`pointer-events-none absolute -top-9 right-0 z-10 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12px] shadow-lg ${t.tip}`}>
                {r.name} · <b className="tnum">{r.sub}</b>
              </div>
            )}
          </li>
        ))}
      </ul>
    </figure>
  );
}

/* ---------------- Stacked bar (part-to-whole, 2–3 categories) ---------------- */

export function StackedBar({
  parts,
  theme = "light",
  label,
}: {
  parts: readonly { method: string; amount: number }[];
  theme?: Theme;
  label: string;
}) {
  const t = T[theme];
  const total = parts.reduce((s, p) => s + p.amount, 0);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <figure className="m-0">
      <figcaption className="sr-only">{label}</figcaption>
      <div className="relative">
        <div className="flex h-3.5 w-full gap-[2px]">
          {parts.map((p, i) => (
            <div
              key={p.method}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              className={`h-full transition-opacity ${i === 0 ? "rounded-l-[4px]" : ""} ${i === parts.length - 1 ? "rounded-r-[4px]" : ""}`}
              style={{ width: `${(p.amount / total) * 100}%`, background: t.series[i], opacity: hover === null || hover === i ? 1 : 0.45 }}
            />
          ))}
        </div>
        {hover !== null && (
          <div className={`pointer-events-none absolute -top-10 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12px] shadow-lg ${t.tip}`}>
            {parts[hover].method} · <b className="tnum">{peso(parts[hover].amount, { decimals: false })}</b> ({Math.round((parts[hover].amount / total) * 100)}%)
          </div>
        )}
      </div>
      {/* legend: identity never by color alone */}
      <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {parts.map((p, i) => (
          <li key={p.method} className="flex items-center gap-2 text-[13px]">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: t.series[i] }} aria-hidden />
            <span className={t.text}>{p.method}</span>
            <span className={`tnum ml-auto font-semibold sm:ml-0 ${t.strong}`}>{Math.round((p.amount / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
