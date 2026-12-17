"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/**
 * Modal sheet: slides up from the bottom on phones, centered dialog on tablets+.
 * Esc / backdrop closes. Focus moves into the panel and is restored on close.
 */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);

  // Pull the header down to close, like a native sheet (phones only).
  const move = (y: number) => {
    if (drag.current === null || !panel.current) return;
    panel.current.style.translate = `0 ${Math.max(0, y - drag.current)}px`;
  };
  const release = (y: number) => {
    if (drag.current === null || !panel.current) return;
    const far = y - drag.current > 90;
    drag.current = null;
    panel.current.style.transition = "translate 200ms ease-out";
    panel.current.style.translate = "";
    if (far) onClose();
  };

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] animate-[fade_160ms_ease-out]" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`relative flex max-h-[92dvh] w-full ${width} flex-col overflow-hidden rounded-t-[28px] bg-paper shadow-[0_40px_100px_-30px_rgba(14,17,22,0.5)] outline-none animate-[sheet_260ms_cubic-bezier(0.22,1,0.36,1)] sm:rounded-[28px]`}
      >
        <div
          className="relative flex touch-none items-start justify-between gap-4 border-b border-line px-5 pb-4 pt-6 sm:touch-auto sm:px-6 sm:pt-5"
          onTouchStart={(e) => {
            if (window.innerWidth >= 640 || !panel.current) return;
            panel.current.style.transition = "none";
            drag.current = e.touches[0].clientY;
          }}
          onTouchMove={(e) => move(e.touches[0].clientY)}
          onTouchEnd={(e) => release(e.changedTouches[0].clientY)}
        >
          <span className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-line sm:hidden" aria-hidden />
          <div className="min-w-0">
            <h2 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.02em]">{title}</h2>
            {subtitle && <div className="mt-1 text-[14px] text-muted">{subtitle}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-mist transition hover:bg-line"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="border-t border-line bg-paper px-5 py-4 sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}
