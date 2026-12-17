"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, Lock } from "lucide-react";
import { PRESETS, type Preset } from "@/lib/report-range";
import { Sheet } from "@/components/app/ui/sheet";
import { Button } from "@/components/app/ui/button";

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const parse = (s: string) => new Date(`${s}T00:00:00Z`);
const nice = (s: string) => new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(parse(s));

/** Our own range calendar: tap the first day, then the last. */
function Calendar({ from, to, today, onPick }: { from: string; to: string | null; today: string; onPick: (day: string) => void }) {
  const [month, setMonth] = useState(() => (to ?? from).slice(0, 7));
  const first = parse(`${month}-01`);
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const shift = (n: number) => setMonth(ymd(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + n, 1))).slice(0, 7));
  const nav = "inline-flex size-11 items-center justify-center rounded-full bg-mist transition disabled:opacity-30";

  return (
    <div>
      <div className="flex items-center justify-between">
        <button type="button" className={nav} onClick={() => shift(-1)} aria-label="Previous month">
          <ChevronLeft className="size-5" />
        </button>
        <p className="font-display text-[17px] font-semibold">{new Intl.DateTimeFormat("en-PH", { month: "long", year: "numeric", timeZone: "UTC" }).format(first)}</p>
        <button type="button" className={nav} onClick={() => shift(1)} disabled={month >= today.slice(0, 7)} aria-label="Next month">
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-7 text-center text-[12px] font-semibold text-subtle" aria-hidden>
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div key={month} className="mt-1 grid animate-[fade_180ms_ease-out] grid-cols-7 gap-y-1">
        {Array.from({ length: first.getUTCDay() }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, "0")}`;
          const edge = day === from || day === to;
          const inside = !!to && day > from && day < to;
          return (
            <button
              key={day}
              type="button"
              disabled={day > today}
              aria-pressed={edge || inside}
              aria-label={nice(day)}
              onClick={() => onPick(day)}
              className={`tnum mx-auto flex h-11 w-full max-w-11 items-center justify-center rounded-full text-[15px] transition disabled:opacity-25 ${
                edge ? "bg-pandan-600 font-semibold text-white" : inside ? "bg-pandan-600/20 font-semibold" : "hover:bg-mist"
              } ${day === today && !edge ? "ring-1 ring-pandan-500" : ""}`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Preset chips and the custom dates. Longer ranges are Growth: shown, but locked on Starter. */
export function RangeBar({ preset, canLong, fromYmd, toYmd, today }: { preset: Preset; canLong: boolean; fromYmd: string; toYmd: string; today: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  // The tapped chip lights up at once; the numbers follow.
  const [tapped, setTapped] = useState<string | null>(null);
  useEffect(() => setTapped(null), [preset, fromYmd, toYmd]);
  const active = tapped ?? preset;
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(fromYmd);
  const [to, setTo] = useState<string | null>(toYmd);

  const show = () => {
    setOpen(false);
    setTapped("custom");
    start(() => router.push(`/app/reports?range=custom&from=${from}&to=${to ?? from}`));
  };
  const pick = (day: string) => {
    if (to !== null || day < from) {
      setFrom(day);
      setTo(null);
    } else setTo(day);
  };

  return (
    <div className="space-y-3">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {PRESETS.map((p) => {
          const locked = p.growth && !canLong;
          const cls = `inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition ${
            active === p.id ? "bg-ink text-on-ink" : locked ? "bg-mist text-subtle" : "bg-paper text-ink-2 ring-1 ring-line"
          }`;
          return locked ? (
            <span key={p.id} className={cls} title="Growth plan">
              <Lock className="size-3.5" aria-hidden /> {p.label}
            </span>
          ) : (
            <Link key={p.id} href={`/app/reports?range=${p.id}`} prefetch onClick={() => p.id !== preset && setTapped(p.id)} className={cls} aria-current={active === p.id ? "true" : undefined}>
              {p.label}
              {tapped === p.id && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
            </Link>
          );
        })}
      </div>
      {canLong && (
        <button
          type="button"
          onClick={() => {
            setFrom(fromYmd);
            setTo(toYmd);
            setOpen(true);
          }}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-paper px-4 text-[14px] font-semibold ring-1 transition ${active === "custom" ? "ring-pandan-600" : "ring-line"}`}
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CalendarDays className="size-4 text-pandan-600" aria-hidden />}
          {nice(fromYmd)}
          {fromYmd !== toYmd && ` to ${nice(toYmd)}`}
        </button>
      )}
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Pick dates"
        subtitle={to ? (from === to ? nice(from) : `${nice(from)} to ${nice(to)}`) : `${nice(from)}. Now tap the last day.`}
        width="max-w-md"
        footer={
          <Button size="lg" className="w-full" onClick={show}>
            Show sales
          </Button>
        }
      >
        <Calendar from={from} to={to} today={today} onPick={pick} />
      </Sheet>
    </div>
  );
}
