// Small drawings for the menu items in the hero's register preview.

export type ArtKind = "mug" | "latte" | "glass" | "bun" | "swirl" | "croissant";

export function ItemArt({ kind, color }: { kind: ArtKind; color: string }) {
  return (
    <svg viewBox="0 0 48 36" className="aspect-[4/3] w-full rounded-lg bg-mist">
      <ellipse cx="24" cy="31" rx="13" ry="1.8" fill="#000" opacity="0.25" />
      {(kind === "mug" || kind === "latte") && (
        <>
          <path d="M13 13h20v11a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7z" fill="#f1ede4" />
          <path d="M33 16h2.5a4 4 0 0 1 0 8H33" fill="none" stroke="#f1ede4" strokeWidth="2.4" />
          <ellipse cx="23" cy="13.5" rx="10" ry="3" fill={color} />
          {kind === "latte" && <path d="M23 15.4c-3-1.400-4-3 -1.800-3.400 1-.200 1.600.5 1.800 1 .2-.5.8-1.200 1.800-1 2.200.4 1.200 2-1.800 3.400z" fill="#fff6e8" />}
          <path d="M19 8c-2-2 2-3 0-5.500M27 8c-2-2 2-3 0-5.500" fill="none" stroke="#9aa4ae" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
      {kind === "glass" && (
        <>
          <path d="M26 9l5-7" stroke="#5ee6c3" strokeWidth="2" strokeLinecap="round" />
          <path d="M14.500 8h19l-3 22a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.700z" fill="#dfe7ea" opacity="0.28" />
          <path d="M15.800 13h16.400l-2.3 17a1.5 1.5 0 0 1-1.500 1.200h-8.800a1.5 1.5 0 0 1-1.500-1.200z" fill={color} />
          <rect x="18" y="14.500" width="5" height="5" rx="1" fill="#fff" opacity="0.45" transform="rotate(-12 20 17)" />
          <rect x="25" y="17" width="4.500" height="4.500" rx="1" fill="#fff" opacity="0.35" transform="rotate(14 27 19)" />
        </>
      )}
      {kind === "bun" && (
        <>
          <path d="M9 27c0-10 7-16 15-16s15 6 15 16c0 2-2 3-4 3H13c-2 0-4-1-4-3z" fill={color} />
          <path d="M14 21c2-5 6-7 10-7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
          <g fill="#f3e3c4">
            <circle cx="21" cy="19" r=".9" />
            <circle cx="28" cy="18" r=".9" />
            <circle cx="30" cy="23" r=".9" />
            <circle cx="19" cy="25" r=".9" />
          </g>
        </>
      )}
      {kind === "swirl" && (
        <>
          <path d="M9 28c0-9 6-17 15-17s15 8 15 17c0 2-7 3-15 3S9 30 9 28z" fill={color} />
          <path d="M24 16c6 0 10 4 9 8-1 4-7 5-12 3s-5-7 0-8 7 2 6 4-4 2-4 0" fill="none" stroke="#b9772f" strokeWidth="1.6" strokeLinecap="round" />
          <g fill="#fff8e6">
            <rect x="17" y="14" width="3" height="1.2" rx=".6" transform="rotate(-30 18 15)" />
            <rect x="27" y="13.500" width="3" height="1.2" rx=".6" transform="rotate(25 28 14)" />
            <rect x="31" y="21" width="3" height="1.2" rx=".6" transform="rotate(55 32 22)" />
          </g>
        </>
      )}
      {kind === "croissant" && (
        <>
          <path d="M6 28c2-11 9-17 18-17s16 6 18 17c-4 1-7-.5-9-4-2 4-5 6-9 6s-7-2-9-6c-2 3.500-5 5-9 4z" fill={color} />
          <path d="M15 24c0-6 3-11 6-12.500M33 24c0-6-3-11-6-12.500M24 30V11.500" fill="none" stroke="#a9692a" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
