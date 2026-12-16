import type { SVGProps } from "react";

/** The Sinop mark (ring and dot) as a nav icon. The ring takes the text colour; the dot stays mint. */
export function SinopMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="84 86 346 346" fill="none" {...props}>
      <circle cx="242" cy="270" r="118" stroke="currentColor" strokeWidth="58" />
      <circle cx="372" cy="140" r="44" fill="#5EE6C3" />
    </svg>
  );
}
