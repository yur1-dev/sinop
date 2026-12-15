"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { XCircle } from "lucide-react";
import { sanitize, validate, type InputKind } from "@/lib/input-rules";

type Tip = { msg: string; left: number; top: number; width: number; below: boolean };
type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const nativeValueSetter = Object.getOwnPropertyDescriptor(typeof HTMLInputElement !== "undefined" ? HTMLInputElement.prototype : {}, "value")?.set;

const labelOf = (el: Field): string => {
  const label = el.closest("label");
  const text = label && Array.from(label.childNodes).find((n) => n.nodeType === 3 && n.textContent?.trim())?.textContent?.trim();
  return text ?? el.getAttribute("aria-label") ?? "";
};

function messageFor(el: Field): string {
  const v = el.validity;
  if (v.customError) return el.validationMessage;
  if (v.valueMissing) {
    if (el.hasAttribute("data-select-proxy")) return "Choose one.";
    const l = labelOf(el);
    return l ? `${l} is required.` : "Fill this in.";
  }
  if (v.typeMismatch) return el.getAttribute("type") === "email" ? "Enter a valid email address." : "That doesn't look right.";
  if (v.tooShort) return `Use at least ${(el as HTMLInputElement).minLength} characters.`;
  if (v.patternMismatch) return el.getAttribute("title") || "That doesn't look right.";
  if (v.rangeUnderflow) return `Must be ${(el as HTMLInputElement).min} or more.`;
  if (v.rangeOverflow) return `Must be ${(el as HTMLInputElement).max} or less.`;
  return el.validationMessage || "That doesn't look right.";
}

/**
 * Mounted once per page group. Two jobs, both so every form looks and behaves the same:
 *  1. Fields marked data-kind="phone|digits|pin|decimal|tin" only accept valid characters as you type or paste.
 *  2. The browser's grey "Please fill out this field" bubble is replaced by our own red message,
 *     and the bad field gets a red border. The server still re-checks everything.
 */
export function FormEnhancer() {
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    let timer = 0;
    let batch = false;
    const hide = () => {
      window.clearTimeout(timer);
      setTip(null);
    };
    const anchorOf = (el: Field): HTMLElement => (el.hasAttribute("data-select-proxy") ? ((el.closest("[data-select]") as HTMLElement) ?? el) : el);
    const markEl = (el: Field): HTMLElement => (el.hasAttribute("data-select-proxy") ? ((el.closest("[data-select]")?.querySelector("button") as HTMLElement) ?? el) : el);
    const show = (el: Field) => {
      const r = anchorOf(el).getBoundingClientRect();
      const width = Math.min(320, window.innerWidth - 24);
      const left = Math.min(Math.max(12, r.left), window.innerWidth - width - 12);
      const below = r.top < 90;
      setTip({ msg: messageFor(el), left, top: below ? r.bottom + 8 : r.top - 8, width, below });
      window.clearTimeout(timer);
      timer = window.setTimeout(hide, 5000);
    };
    const flag = (el: Field) => markEl(el).setAttribute("aria-invalid", "true");
    const unflag = (el: Field) => markEl(el).removeAttribute("aria-invalid");
    const isField = (t: EventTarget | null): t is Field => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;
    const kindOf = (el: Field) => el.dataset.kind as InputKind | undefined;

    // 1) type-ahead filtering
    const onInput = (e: Event) => {
      const el = e.target;
      if (!isField(el)) return;
      const kind = kindOf(el);
      if (kind && el instanceof HTMLInputElement && !(e as InputEvent).isComposing) {
        const before = el.value;
        const clean = sanitize(kind, before);
        if (clean !== before) {
          const caret = el.selectionStart ?? before.length;
          const keep = sanitize(kind, before.slice(0, caret)).length;
          // The native setter (not el.value =) so React still notices the change and updates its state.
          nativeValueSetter?.call(el, clean);
          el.setSelectionRange?.(keep, keep);
        }
        el.setCustomValidity(validate(kind, el.value) ?? "");
      }
      if (el.getAttribute("aria-invalid") === "true" && el.checkValidity()) unflag(el);
      hide();
    };
    // keep the rule state right when someone tabs through a prefilled field
    const onFocusIn = (e: Event) => {
      const el = e.target;
      if (isField(el) && el instanceof HTMLInputElement && kindOf(el)) el.setCustomValidity(validate(kindOf(el)!, el.value) ?? "");
    };
    const onFocusOut = (e: Event) => {
      const el = e.target;
      if (!isField(el) || !kindOf(el) || !(el instanceof HTMLInputElement) || !el.value.trim()) return;
      el.setCustomValidity(validate(kindOf(el)!, el.value) ?? "");
      if (!el.checkValidity()) {
        flag(el);
        show(el);
      }
    };

    // 2) our own message instead of the browser's bubble
    const onInvalid = (e: Event) => {
      const el = e.target;
      if (!isField(el)) return;
      e.preventDefault();
      flag(el);
      if (batch) return; // several fields invalid at once: only talk about the first
      batch = true;
      queueMicrotask(() => (batch = false));
      const target = el.hasAttribute("data-select-proxy") ? markEl(el) : el;
      target.focus({ preventScroll: true });
      anchorOf(el).scrollIntoView({ block: "center", behavior: "smooth" });
      show(el);
    };
    const onDown = () => hide();

    document.addEventListener("input", onInput, true);
    document.addEventListener("focusin", onFocusIn, true);
    document.addEventListener("focusout", onFocusOut, true);
    document.addEventListener("invalid", onInvalid, true);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("resize", hide);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("focusin", onFocusIn, true);
      document.removeEventListener("focusout", onFocusOut, true);
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("resize", hide);
    };
  }, []);

  if (!tip || typeof document === "undefined") return null;
  return createPortal(
    <div
      role="alert"
      style={{ position: "fixed", left: tip.left, width: tip.width, top: tip.top, transform: tip.below ? undefined : "translateY(-100%)" }}
      className="pointer-events-none z-[80] flex animate-[fade_120ms_ease-out] items-start gap-2.5 rounded-xl bg-[#fde8e8] px-3.5 py-2.5 text-[14px] font-medium text-[#a3242a] shadow-[0_12px_30px_-12px_rgba(163,36,42,0.45)]"
    >
      <XCircle aria-hidden className="mt-0.5 size-[18px] shrink-0" />
      <span>{tip.msg}</span>
    </div>,
    document.body,
  );
}
