"use client";

import { Children, Fragment, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

type Opt = { value: string; label: React.ReactNode; text: string; disabled: boolean };

const textOf = (n: React.ReactNode): string =>
  typeof n === "string" || typeof n === "number" ? String(n) : Array.isArray(n) ? n.map(textOf).join("") : isValidElement(n) ? textOf((n.props as { children?: React.ReactNode }).children) : "";

/** Reads the <option> children so existing markup keeps working. */
function parseOptions(children: React.ReactNode): Opt[] {
  const out: Opt[] = [];
  const walk = (nodes: React.ReactNode) =>
    Children.forEach(nodes, (c) => {
      if (!isValidElement(c)) return;
      const p = c.props as { value?: string | number; children?: React.ReactNode; disabled?: boolean };
      if (c.type === Fragment) return walk(p.children);
      if (c.type === "option") {
        const text = textOf(p.children);
        out.push({ value: p.value !== undefined ? String(p.value) : text, label: p.children, text, disabled: !!p.disabled });
      }
    });
  walk(children);
  return out;
}

/**
 * The one dropdown used everywhere: our own list (white card, rounded rows, green check) instead of the browser's.
 *  - works with the keyboard (arrows, Home/End, Enter, Esc, type-to-jump) and with a finger (48px rows)
 *  - submits with the form like a normal field, and takes part in `required` validation
 *  - default: full width under a <Field> label | inline: no top margin | compact: shorter, for tables
 */
export function Select({
  name,
  value,
  defaultValue,
  onValueChange,
  required,
  disabled,
  placeholder = "Choose one",
  inline,
  compact,
  wrapperClassName = "",
  className = "",
  id,
  "aria-label": ariaLabel,
  children,
}: {
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (v: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  inline?: boolean;
  compact?: boolean;
  wrapperClassName?: string;
  className?: string;
  id?: string;
  "aria-label"?: string;
  children: React.ReactNode;
}) {
  const options = useMemo(() => parseOptions(children), [children]);
  const initial = defaultValue ?? options.find((o) => !o.disabled)?.value ?? "";
  const [inner, setInner] = useState(initial);
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ s: "", t: 0 });
  const uid = useId();
  const listId = `${uid}-list`;

  const selected = options.find((o) => o.value === current);
  const showPlaceholder = !selected || (selected.value === "" && selected.disabled);

  const choose = useCallback(
    (v: string) => {
      if (value === undefined) setInner(v);
      onValueChange?.(v);
      setOpen(false);
      btn.current?.focus();
      // let `required` validation + our red state clear right away
      wrap.current?.querySelector<HTMLInputElement>("input[data-select-proxy]")?.removeAttribute("aria-invalid");
      btn.current?.removeAttribute("aria-invalid");
    },
    [onValueChange, value],
  );

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    const want = Math.min(320, options.length * 48 + 14);
    const up = below < want && above > below;
    const room = Math.max(120, up ? above : below);
    setPos({ left: r.left, width: r.width, maxH: Math.min(320, room), ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) });
  }, [options.length]);

  const openList = useCallback(() => {
    if (disabled) return;
    place();
    setActive(Math.max(0, options.findIndex((o) => o.value === current && !o.disabled)));
    setOpen(true);
  }, [current, disabled, options, place]);

  // follow the page while open; close on outside tap / scroll elsewhere / resize
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!list.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    const scroll = (e: Event) => {
      if (list.current && e.target instanceof Node && list.current.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", down, true);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", place);
    };
  }, [open, place]);

  useLayoutEffect(() => {
    if (open && active >= 0) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  // form.reset() (React does this after a successful action) puts the value back
  useEffect(() => {
    const form = wrap.current?.closest("form");
    if (!form || value !== undefined) return;
    const reset = () => setInner(initial);
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [initial, value]);

  const move = (dir: 1 | -1, from = active) => {
    for (let i = from + dir; i >= 0 && i < options.length; i += dir) if (!options[i].disabled) return setActive(i);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation(); // don't also close a sheet behind us
      setOpen(false);
    } else if (e.key === "ArrowDown") (e.preventDefault(), move(1));
    else if (e.key === "ArrowUp") (e.preventDefault(), move(-1));
    else if (e.key === "Home") (e.preventDefault(), move(1, -1));
    else if (e.key === "End") (e.preventDefault(), move(-1, options.length));
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (active >= 0 && !options[active].disabled) choose(options[active].value);
    } else if (e.key === "Tab") setOpen(false);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      const now = Date.now();
      typed.current.s = now - typed.current.t > 600 ? e.key.toLowerCase() : typed.current.s + e.key.toLowerCase();
      typed.current.t = now;
      const i = options.findIndex((o) => !o.disabled && o.text.toLowerCase().startsWith(typed.current.s));
      if (i >= 0) setActive(i);
    }
  };

  const h = compact ? "h-11 text-[14px]" : "h-12 text-[16px]";

  return (
    <div ref={wrap} data-select className={`relative ${inline ? "" : "mt-1.5"} ${wrapperClassName}`}>
      <button
        ref={btn}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 text-left outline-none transition aria-[invalid=true]:border-danger aria-[invalid=true]:ring-4 aria-[invalid=true]:ring-danger/10 ${h} ${
          open ? "border-pandan-600 ring-4 ring-pandan-600/10" : "border-line hover:border-pandan-600/40 focus-visible:border-pandan-600 focus-visible:ring-4 focus-visible:ring-pandan-600/10"
        } disabled:cursor-not-allowed disabled:bg-mist ${className}`}
      >
        <span className={`min-w-0 truncate ${showPlaceholder ? "text-subtle" : "text-ink"}`}>{showPlaceholder ? placeholder : selected!.label}</span>
        <ChevronDown aria-hidden className={`${compact ? "size-4" : "size-[18px]"} shrink-0 text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>
      {/* The form value. A real (invisible) input so `required` works and the value submits. */}
      <input
        data-select-proxy
        tabIndex={-1}
        aria-hidden
        autoComplete="off"
        name={name}
        required={required}
        value={current}
        onChange={() => {}}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <ul
            ref={list}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            style={{ position: "fixed", left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
            className="z-[70] min-w-[180px] animate-[fade_120ms_ease-out] overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-[0_24px_60px_-24px_rgba(14,17,22,0.4)]"
          >
            {options.map((o, i) => {
              const on = o.value === current;
              return (
                <li
                  key={`${o.value}-${i}`}
                  role="option"
                  aria-selected={on}
                  aria-disabled={o.disabled || undefined}
                  onPointerDown={(e) => e.preventDefault()}
                  onMouseMove={() => !o.disabled && setActive(i)}
                  onClick={() => !o.disabled && choose(o.value)}
                  className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 text-[15px] sm:min-h-11 ${
                    o.disabled ? "cursor-not-allowed text-subtle" : on ? "font-semibold text-pandan-700" : "text-ink"
                  } ${active === i && !o.disabled ? "bg-mist" : ""} ${on ? "bg-pandan-50" : ""}`}
                >
                  <span className="min-w-0 truncate">{o.label}</span>
                  {on && <Check aria-hidden className="size-4 shrink-0 text-pandan-600" />}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </div>
  );
}
