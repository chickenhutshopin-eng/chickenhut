"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2, X } from "lucide-react";
import { input, Toggle } from "@/components/admin/AdminShell";
import { slug } from "@/lib/options";
import type { OptionGroup } from "@/lib/types";

const move = <T,>(list: T[], i: number, d: -1 | 1) => {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
};

/** Fresh copy of a template with ids that don't clash with the item's groups. */
function fromTemplate(t: OptionGroup, existing: OptionGroup[]): OptionGroup {
  let id = t.id || slug(t.name);
  while (existing.some((g) => g.id === id)) id = `${id}-2`;
  return { ...t, id, enabled: true, choices: t.choices.map((c) => ({ ...c })) };
}

/**
 * Edit an item's option groups: Skin, Piece size, Extras… Customers only see
 * groups that are switched on; prices are extra ₹ per kg (meat) or per plate.
 */
export function OptionsEditor({ value, onChange, perKg, templates }: { value: OptionGroup[]; onChange: (v: OptionGroup[]) => void; perKg: boolean; templates: OptionGroup[] }) {
  const setGroup = (i: number, patch: Partial<OptionGroup>) => onChange(value.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  const unused = templates.filter((t) => !value.some((g) => g.name.toLowerCase() === t.name.toLowerCase()));

  return (
    <div className="space-y-3">
      {value.length === 0 && <p className="rounded-xl bg-white px-4 py-3 text-xs text-muted">No options. Customers add this item straight to the cart.</p>}
      {value.map((g, i) => (
        <div key={i} className={`rounded-2xl bg-white p-3 ring-1 ring-ink/10 ${g.enabled ? "" : "opacity-60"}`}>
          <div className="flex items-center gap-2">
            <input value={g.name} onChange={(e) => setGroup(i, { name: e.target.value })} placeholder="Option name, e.g. Skin" aria-label="Option name" className={`${input} font-bold`} />
            <button type="button" onClick={() => setGroup(i, { enabled: !g.enabled })} title={g.enabled ? "Showing to customers. Tap to hide." : "Hidden from customers. Tap to show."} className="rounded-lg p-2 text-muted hover:bg-page" aria-label={g.enabled ? "Hide option" : "Show option"}>
              {g.enabled ? <Eye size={17} /> : <EyeOff size={17} />}
            </button>
            <button type="button" onClick={() => onChange(move(value, i, -1))} className="rounded-lg p-1.5 text-muted hover:bg-page" aria-label="Move up">
              <ArrowUp size={15} />
            </button>
            <button type="button" onClick={() => onChange(move(value, i, 1))} className="rounded-lg p-1.5 text-muted hover:bg-page" aria-label="Move down">
              <ArrowDown size={15} />
            </button>
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-mirch hover:bg-mirch/10" aria-label="Remove option">
              <Trash2 size={16} />
            </button>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
            {(["one", "many"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setGroup(i, { type: t, required: t === "one" ? g.required : false })} className={`rounded-lg px-2.5 py-1.5 ${g.type === t ? "bg-maroon text-cream" : "bg-page"}`}>
                {t === "one" ? "Pick one" : "Pick any"}
              </button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-muted">
              Must choose <Toggle on={g.required} onChange={(v) => setGroup(i, { required: v })} label="Must choose" />
            </label>
          </div>

          <ul className="mt-3 space-y-1.5">
            {g.choices.map((c, k) => (
              <li key={k} className="flex items-center gap-2">
                {g.type === "one" && (
                  <input type="radio" name={`def-${i}`} checked={(g.def ?? g.choices[0]?.id) === c.id && !!c.id} onChange={() => setGroup(i, { def: c.id })} title="Picked to begin with" aria-label={`${c.label} picked to begin with`} className="accent-maroon" disabled={!c.id} />
                )}
                <input value={c.label} onChange={(e) => setGroup(i, { choices: g.choices.map((x, j) => (j === k ? { ...x, label: e.target.value } : x)) })} placeholder="Choice" aria-label="Choice name" className={`${input} py-2 ${c.available ? "" : "line-through"}`} />
                <label className="flex shrink-0 items-center gap-1 rounded-xl bg-page px-2 py-2 ring-1 ring-ink/10">
                  <span className="text-xs text-muted">+₹</span>
                  <input inputMode="numeric" value={c.price ? String(c.price) : ""} placeholder="0" onChange={(e) => setGroup(i, { choices: g.choices.map((x, j) => (j === k ? { ...x, price: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)) })} aria-label={`Extra price for ${c.label}`} className="w-12 bg-transparent text-right text-sm font-bold outline-none" />
                  {perKg && <span className="text-[10px] text-muted">/kg</span>}
                </label>
                <Toggle on={c.available} onChange={(v) => setGroup(i, { choices: g.choices.map((x, j) => (j === k ? { ...x, available: v } : x)) })} label={`${c.label} available`} />
                <button type="button" onClick={() => setGroup(i, { choices: g.choices.filter((_, j) => j !== k) })} className="p-1 text-muted hover:text-mirch" aria-label={`Remove ${c.label}`}>
                  <X size={15} />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setGroup(i, { choices: [...g.choices, { id: "", label: "", price: 0, available: true }] })} className="mt-2 flex items-center gap-1 text-xs font-bold text-maroon">
            <Plus size={14} /> Add a choice
          </button>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-muted">Add:</span>
        {unused.map((t) => (
          <button key={t.id + t.name} type="button" onClick={() => onChange([...value, fromTemplate(t, value)])} className="rounded-full bg-white px-3 py-1.5 text-xs font-bold ring-1 ring-ink/15 hover:ring-maroon">
            + {t.name}
          </button>
        ))}
        <button type="button" onClick={() => onChange([...value, { id: "", name: "", type: "one", required: true, enabled: true, choices: [{ id: "", label: "", price: 0, available: true }] }])} className="rounded-full bg-maroon px-3 py-1.5 text-xs font-bold text-cream">
          + Blank option
        </button>
      </div>
    </div>
  );
}
