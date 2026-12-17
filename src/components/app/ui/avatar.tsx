/* eslint-disable @next/next/no-img-element */
/** A person's photo when we have one, otherwise their initial. */
export function Avatar({ name, url, className = "size-11 text-[17px]" }: { name: string; url?: string; className?: string }) {
  return (
    <span className={`gem relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-semibold ${className}`} aria-hidden>
      {name.trim().slice(0, 1).toUpperCase() || "?"}
      {url && <img src={url} alt="" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" />}
    </span>
  );
}
