import { AlertTriangle, CheckCircle2, Info, WifiOff, XCircle } from "lucide-react";

export type Status = "success" | "warning" | "danger" | "info" | "neutral";

// Status colors are reserved for state and ALWAYS ship with an icon + text, never color alone.
const statusStyle: Record<Status, { cls: string; Icon: typeof Info }> = {
  success: { cls: "bg-pandan-50 text-pandan-700", Icon: CheckCircle2 },
  warning: { cls: "bg-[#fdf1dc] text-[#8a5a0f]", Icon: AlertTriangle },
  danger: { cls: "bg-[#fde8e8] text-[#a3242a]", Icon: XCircle },
  info: { cls: "bg-[#e7eefc] text-[#2b56b8]", Icon: Info },
  neutral: { cls: "bg-mist text-ink-2", Icon: Info },
};

export function StatusBadge({ status, children, icon = true }: { status: Status; children: React.ReactNode; icon?: boolean }) {
  const { cls, Icon } = statusStyle[status];
  return (
    <span className={`inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-semibold ${cls}`}>
      {icon && <Icon className="size-3.5" aria-hidden />}
      {children}
    </span>
  );
}

export function Banner({ status, title, children }: { status: Status; title: string; children?: React.ReactNode }) {
  const { cls, Icon } = statusStyle[status];
  return (
    <div role="status" className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${cls}`}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="text-[14px]">
        <p className="font-semibold">{title}</p>
        {children && <p className="opacity-85">{children}</p>}
      </div>
    </div>
  );
}

/** Top-of-register offline indicator. Copy follows the brand voice guide. */
export function OfflinePill({ queued }: { queued: number }) {
  return (
    <span className="inline-flex h-9 items-center gap-2 rounded-full bg-[#fdf1dc] px-3 text-[13px] font-semibold text-[#8a5a0f]">
      <WifiOff className="size-4" aria-hidden />
      Offline · {queued} {queued === 1 ? "order" : "orders"} waiting to sync
    </span>
  );
}

export function LivePill({ label = "Live" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-pandan-600">
      <span className="live-dot !bg-pandan-500" aria-hidden />
      {label}
    </span>
  );
}

export function EmptyState({ title, body, icon }: { title: string; body?: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && <div className="mb-4 inline-flex size-14 items-center justify-center rounded-2xl bg-mist text-subtle">{icon}</div>}
      <p className="font-display text-[19px] font-semibold tracking-[-0.02em]">{title}</p>
      {body && <p className="mt-1 max-w-xs text-[14px] text-muted">{body}</p>}
    </div>
  );
}
