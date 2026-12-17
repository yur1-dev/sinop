"use client";

import { useEffect, useRef, useState } from "react";
import type { MenuItem } from "@/types/pos";
import { MenuTile } from "./menu-tile";

/** The whole menu as one long scroll with a heading per category. The tabs follow you, and tapping one jumps there. */
export function MenuBoard({
  sections,
  countFor,
  onSelect,
  render,
  tabsClass = "top-16 lg:static",
  headingClass = "scroll-mt-8 lg:scroll-mt-2",
  gridClass = "grid-cols-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5",
}: {
  sections: { name: string; items: MenuItem[] }[];
  countFor?: (id: string) => number;
  onSelect?: (item: MenuItem) => void;
  /** Draw each item yourself (the public menu); otherwise the register tile is used. */
  render?: (item: MenuItem) => React.ReactNode;
  tabsClass?: string;
  headingClass?: string;
  gridClass?: string;
}) {
  const [on, setOn] = useState(sections[0]?.name ?? "");
  const scroller = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);

  // Which section is under the tabs right now? Works whether the page scrolls (phone) or this box does (wide screen).
  useEffect(() => {
    let frame = 0;
    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const line = (tabs.current?.getBoundingClientRect().bottom ?? 0) + 24;
        const heads = [...(root.current?.querySelectorAll<HTMLElement>("section[data-cat]") ?? [])];
        const current = heads.filter((h) => h.getBoundingClientRect().top <= line).pop() ?? heads[0];
        if (current) setOn(current.dataset.cat!);
      });
    };
    read();
    window.addEventListener("scroll", read, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", read, true);
    };
  }, [sections]);

  // Keep the lit tab in view.
  useEffect(() => {
    const row = tabs.current;
    const tab = row?.querySelector<HTMLElement>(`[aria-current="true"]`);
    if (row && tab) row.scrollLeft = tab.offsetLeft - 16; // instant: a second smooth scroll would cancel the jump
  }, [on]);

  const jump = (name: string) => root.current?.querySelector(`section[data-cat="${CSS.escape(name)}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div ref={root} className="flex min-h-0 flex-1 flex-col">
      {sections.length > 1 && (
        <div ref={tabs} className={`no-scrollbar sticky z-20 flex shrink-0 gap-6 overflow-x-auto border-b border-line bg-paper px-4 sm:px-6 ${tabsClass}`}>
          {sections.map((s) => (
            <button key={s.name} type="button" aria-current={on === s.name} onClick={() => jump(s.name)} className={`relative h-12 shrink-0 text-[15px] font-semibold transition-colors ${on === s.name ? "text-ink" : "text-muted"}`}>
              {s.name}
              <span className={`absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-pandan-600 transition-opacity ${on === s.name ? "opacity-100" : "opacity-0"}`} />
            </button>
          ))}
        </div>
      )}
      <div ref={scroller} className="min-h-0 flex-1 space-y-7 p-4 pb-32 sm:p-6 sm:pb-32 lg:overflow-y-auto lg:pb-10">
        {sections.map((s) => (
          <section key={s.name} data-cat={s.name} aria-label={s.name} className={headingClass}>
            <h2 className="mb-3 font-display text-[20px] font-semibold tracking-[-0.02em]">{s.name}</h2>
            <div className={`grid gap-3 ${gridClass}`}>
              {s.items.map((m) => (
                render ? <div key={m.id} className="min-w-0">{render(m)}</div> : <MenuTile key={m.id} item={m} inCart={countFor?.(m.id) ?? 0} onSelect={onSelect!} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
