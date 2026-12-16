/* eslint-disable @next/next/no-img-element */
// Photo if there is one, otherwise the brand "plate" swatch used on the register tiles.
export function ItemThumb({ url, swatch, name, className = "" }: { url: string; swatch: string; name: string; className?: string }) {
  if (url) return <img src={url} alt="" loading="lazy" decoding="async" className={`object-cover ${className}`} />;
  return (
    <div
      aria-hidden
      className={`flex items-center justify-center font-display text-[20px] font-semibold text-ink/35 ${className}`}
      style={{ background: `radial-gradient(circle at 50% 60%, ${swatch} 0 36%, var(--color-mist) 37%)` }}
    >
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}
