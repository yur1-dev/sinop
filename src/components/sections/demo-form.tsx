"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, Loader2 } from "lucide-react";
import { btnClass } from "@/components/ui/primitives";

type State = { status: "idle" | "sending" | "done" | "error"; error?: string };

const field =
  "mt-2 block min-h-12 w-full rounded-xl border border-line bg-white px-4 text-[16px] text-ink placeholder:text-subtle transition focus:border-pandan-600 focus:outline-none focus:ring-4 focus:ring-pandan-50";

export function DemoForm() {
  const [state, setState] = useState<State>({ status: "idle" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState({ status: "sending" });
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const res = await fetch("/api/demo-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setState({ status: "done" });
    } catch (err) {
      setState({ status: "error", error: err instanceof Error ? err.message : "Something went wrong." });
    }
  }

  if (state.status === "done") {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-line bg-white p-8 text-center">
        <CheckCircle2 className="size-12 text-pandan-600" />
        <h3 className="mt-5 font-display text-[26px] font-semibold tracking-[-0.02em]">Salamat po!</h3>
        <p className="mt-2 max-w-sm text-[15px] text-muted">
          We&apos;ll message you within one working day to schedule your free visit.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-line bg-white p-6 md:p-8" noValidate={false}>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="block text-[14px] font-medium">
          Your name
          <input name="name" required autoComplete="name" className={field} placeholder="Juan dela Cruz" />
        </label>
        <label className="block text-[14px] font-medium">
          Business name
          <input name="business" required autoComplete="organization" className={field} placeholder="Kape ni Ate" />
        </label>
        <label className="block text-[14px] font-medium">
          Type of business
          <span className="relative mt-2 block">
            <select name="businessType" required defaultValue="" className={`${field} !mt-0 cursor-pointer appearance-none pr-11`}>
            <option value="" disabled>
              Choose one
            </option>
            <option value="cafe">Café / coffee shop</option>
            <option value="restaurant">Restaurant / carinderia</option>
            <option value="kiosk">Milk tea / food kiosk</option>
            <option value="bakery">Bakery</option>
            <option value="retail">Retail store</option>
            <option value="other">Other</option>
          </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
          </span>
        </label>
        <label className="block text-[14px] font-medium">
          City / town
          <input name="city" required autoComplete="address-level2" className={field} placeholder="Cabanatuan City" />
        </label>
        <label className="block text-[14px] font-medium">
          Mobile, email or Messenger
          <input name="contact" required className={field} placeholder="09XX XXX XXXX" />
        </label>
        <label className="block text-[14px] font-medium">
          Preferred visit date <span className="text-subtle">(optional)</span>
          <input name="preferredDate" type="date" className={field} />
        </label>
        <label className="block text-[14px] font-medium sm:col-span-2">
          Interested in
          <span className="relative mt-2 block">
            <select name="interest" defaultValue="founding" className={`${field} !mt-0 cursor-pointer appearance-none pr-11`}>
            <option value="founding">Founding 20 offer (POS + website, ₱999/mo)</option>
            <option value="pos">POS only</option>
            <option value="bundle">POS + website bundle</option>
            <option value="website">Website & Google listing only</option>
          </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
          </span>
        </label>
        <label className="block text-[14px] font-medium sm:col-span-2">
          Anything we should know? <span className="text-subtle">(optional)</span>
          <textarea
            name="message"
            rows={3}
            className={`${field} py-3`}
            placeholder="Hal. 2 branches, gumagamit pa ng notebook, gusto ng GCash…"
          />
        </label>
        {/* Honeypot */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      </div>

      {state.status === "error" && (
        <p role="alert" className="mt-5 rounded-xl bg-danger/10 px-4 py-3 text-[14px] text-danger">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={state.status === "sending"} className={btnClass("primary", "mt-6 w-full")}>
        {state.status === "sending" ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Sending…
          </>
        ) : (
          "Book my free setup visit"
        )}
      </button>
      <p className="mt-3 text-center text-[12px] text-subtle">
        We only use this to contact you about Sinop. No spam, promise.
      </p>
    </form>
  );
}
