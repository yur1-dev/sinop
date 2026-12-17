import { Crown, Sparkles, Sprout } from "lucide-react";

const LOOK = {
  Starter: { Icon: Sprout, className: "from-[#3a4652] to-[#232c35] text-white" },
  Growth: { Icon: Sparkles, className: "from-[#5ee6c3] to-[#14a383] text-[#04231c]" },
  Pro: { Icon: Crown, className: "from-[#ffe29a] to-[#e0a526] text-[#3a2600]" },
} as const;

/** The shop's plan as a badge you can spot at a glance. */
export function PlanBadge({ label, className = "" }: { label: string; className?: string }) {
  const { Icon, className: look } = LOOK[label as keyof typeof LOOK] ?? LOOK.Starter;
  return (
    <span className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-br px-3 text-[12px] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] ${look} ${className}`}>
      <Icon className="size-3.5" strokeWidth={2.4} aria-hidden />
      {label}
    </span>
  );
}
