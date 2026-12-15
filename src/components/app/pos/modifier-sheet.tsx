"use client";

import { useMemo, useState } from "react";
import type { MenuItem, OptionChoice, OptionGroup } from "@/types/pos";
import { OPTION_GROUPS } from "@/lib/demo-data";
import { peso } from "@/lib/money";
import { Sheet } from "@/components/app/ui/sheet";
import { Button } from "@/components/app/ui/button";
import { ChoicePill, QtyStepper } from "@/components/app/ui/controls";

/** Choose size / temp / milk / sugar / add-ons before adding to the order. */
export function ModifierSheet({
  item,
  onClose,
  onAdd,
  groups,
}: {
  item: MenuItem | null;
  onClose: () => void;
  onAdd: (item: MenuItem, choices: OptionChoice[], qty: number) => void;
  /** Option groups by id. Defaults to the demo data. */
  groups?: Record<string, OptionGroup>;
}) {
  return (
    <Sheet open={!!item} onClose={onClose} title={item?.name ?? ""} subtitle={item ? peso(item.price) : undefined}>
      {item && <ModifierBody key={item.id} item={item} onAdd={onAdd} all={groups ?? OPTION_GROUPS} />}
    </Sheet>
  );
}

function ModifierBody({
  item,
  onAdd,
  all,
}: {
  item: MenuItem;
  onAdd: (item: MenuItem, choices: OptionChoice[], qty: number) => void;
  all: Record<string, OptionGroup>;
}) {
  const groups = (item.optionGroups ?? []).map((id) => all[id]).filter(Boolean);
  const [picked, setPicked] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(groups.map((g) => [g.id, g.required && g.type === "single" && g.choices[0] ? [g.choices[0].id] : []])),
  );
  const [qty, setQty] = useState(1);

  const chosen = useMemo(
    () => groups.flatMap((g) => g.choices.filter((c) => picked[g.id]?.includes(c.id))),
    [groups, picked],
  );
  const unit = item.price + chosen.reduce((s, c) => s + c.price, 0);
  const missing = groups.filter((g) => g.required && !(picked[g.id]?.length));

  function toggle(gid: string, cid: string) {
    const g = all[gid];
    setPicked((p) => {
      const cur = p[gid] ?? [];
      if (g.type === "single") return { ...p, [gid]: cur[0] === cid && !g.required ? [] : [cid] };
      if (cur.includes(cid)) return { ...p, [gid]: cur.filter((x) => x !== cid) };
      if (g.max && cur.length >= g.max) return p;
      return { ...p, [gid]: [...cur, cid] };
    });
  }

  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <fieldset key={g.id}>
          <legend className="mb-2.5 flex w-full items-center justify-between text-[14px] font-semibold">
            {g.name}
            <span className="text-[12px] font-medium text-subtle">
              {g.required ? "Required" : g.type === "multi" ? `Optional · up to ${g.max}` : "Optional"}
            </span>
          </legend>
          <div role={g.type === "single" ? "radiogroup" : "group"} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {g.choices.map((c) => (
              <ChoicePill
                key={c.id}
                multi={g.type === "multi"}
                selected={!!picked[g.id]?.includes(c.id)}
                label={c.label}
                price={c.price ? `+${peso(c.price, { decimals: false })}` : undefined}
                onClick={() => toggle(g.id, c.id)}
              />
            ))}
          </div>
        </fieldset>
      ))}
      {groups.length === 0 && <p className="text-[15px] text-muted">No options for this item.</p>}

      <div className="sticky bottom-0 -mx-5 flex items-center gap-3 border-t border-line bg-white px-5 pt-4 sm:-mx-6 sm:px-6">
        <QtyStepper value={qty} onChange={setQty} min={1} label={item.name} />
        <Button
          size="lg"
          className="flex-1"
          disabled={missing.length > 0}
          onClick={() => onAdd(item, chosen, qty)}
        >
          Add · <span className="tnum">{peso(unit * qty)}</span>
        </Button>
      </div>
    </div>
  );
}
