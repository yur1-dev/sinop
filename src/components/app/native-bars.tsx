"use client";

import { useEffect } from "react";

type BarsPlugin = { set(c: { top: string; bottom: string }): Promise<void> };

/**
 * Inside the Android app only: tells the phone what colour to paint behind its status and navigation bars,
 * so they match whatever is on screen (light, dark, or the always-dark lock screen).
 */
export function NativeBars() {
  useEffect(() => {
    const bars = (window as unknown as { Capacitor?: { Plugins?: { SinopBars?: BarsPlugin } } }).Capacitor?.Plugins?.SinopBars;
    if (!bars) return;
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.canvas.width = ctx.canvas.height = 1;

    // First solid background from this element upwards, as #rrggbb (the canvas understands oklab and friends).
    const colourOf = (from: Element | null, fullWidth: boolean): string | null => {
      for (let el = from; el; el = el.parentElement) {
        if (fullWidth && el.getBoundingClientRect().width < window.innerWidth * 0.95) continue;
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = "rgba(0,0,0,0)";
        ctx.fillStyle = getComputedStyle(el).backgroundColor;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        if (a >= 200) return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
      }
      return null;
    };

    let last = "";
    let timer = 0;
    const update = () => {
      const bottom = colourOf(document.querySelector("main") ?? document.body, false);
      const top = colourOf(document.elementFromPoint(window.innerWidth / 2, 1), true) ?? bottom;
      if (!top || !bottom || top + bottom === last) return;
      last = top + bottom;
      void bars.set({ top, bottom }).catch(() => {});
    };
    const soon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(update, 120);
    };

    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const watcher = new MutationObserver(soon);
    watcher.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-theme", "class"] });
    dark.addEventListener("change", soon);
    window.addEventListener("scroll", soon, { passive: true });
    soon();
    return () => {
      window.clearTimeout(timer);
      watcher.disconnect();
      dark.removeEventListener("change", soon);
      window.removeEventListener("scroll", soon);
    };
  }, []);
  return null;
}
