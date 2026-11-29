"use client";

import { ReactNode, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Minus, Plus, Snowflake, X } from "lucide-react";
import { Photo } from "@/components/shop/Photo";
import { defaultPicks, resolvePicks, visibleGroups } from "@/lib/options";
import { dishPrice, inr, kgLabel } from "@/lib/pricing";
import type { Cut, Dish, OptionGroup, Picks, Portion } from "@/lib/types";

/** Bottom sheet on phones, centred dialog on larger screens. */
export function Sheet({ title, sub, image, onClose, children, footer }: { title: string; sub?: string; image?: string; onClose: () => void; children: ReactNode; footer: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={onClose}>
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[88svh] w-full flex-col overflow-hidden rounded-t-3xl bg-white sm:max-w-md sm:rounded-3xl"
      >
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow">
          <X size={17} />
        </button>
        {image ? (
          <div className="relative h-40 shrink-0">
            <Photo src={image} alt="" sizes="448px" />
            <div className="absolute inset-0 bg-gradient-to-t from-maroon via-maroon/30 to-transparent" />
            <div className="absolute bottom-3 left-4 right-14 text-cream">
              <p className="font-display text-2xl font-black uppercase leading-none">{title}</p>
              {sub && <p className="mt-1 line-clamp-2 text-xs opacity-85">{sub}</p>}
            </div>
          </div>
        ) : (
          <div className="p-4 pr-14">
            <p className="font-display text-2xl font-black uppercase leading-none">{title}</p>
            {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
        <div className="pb-safe border-t border-ink/10 px-4 pt-4 [--pb:1.25rem]">{footer}</div>
      </motion.div>
    </motion.div>
  );
}

export function Qty({ q, onChange, min = 1 }: { q: number; onChange: (n: number) => void; min?: number }) {
  return (
    <span className="flex h-11 items-center rounded-xl bg-maroon/10 font-extrabold text-maroon">
      <button type="button" onClick={() => onChange(Math.max(min, q - 1))} aria-label="Less" className="flex h-full w-10 items-center justify-center">
        <Minus size={15} strokeWidth={3} />
      </button>
      <span className="w-5 text-center">{q}</span>
      <button type="button" onClick={() => onChange(Math.min(20, q + 1))} aria-label="More" className="flex h-full w-10 items-center justify-center">
        <Plus size={15} strokeWidth={3} />
      </button>
    </span>
  );
}

const option = (on: boolean) => `rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${on ? "border-maroon bg-maroon/[0.06] text-maroon" : "border-ink/15 hover:border-ink/30"}`;

/** Every option group the shop has switched on for this item. */
function Options({ groups, picks, setPicks, perKg }: { groups: OptionGroup[]; picks: Picks; setPicks: (p: Picks) => void; perKg: boolean }) {
  return (
    <>
      {visibleGroups(groups).map((g) => {
        const sel = picks[g.id] ?? [];
        const toggle = (id: string) => {
          if (g.type === "one") setPicks({ ...picks, [g.id]: sel.includes(id) && !g.required ? [] : [id] });
          else setPicks({ ...picks, [g.id]: sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id] });
        };
        const live = g.choices.filter((c) => c.available);
        const wide = live.some((c) => c.price > 0) || g.type === "many";
        return (
          <div key={g.id}>
            <p className="flex items-baseline justify-between text-sm font-bold">
              {g.name}
              <span className="text-[0.6875rem] font-semibold text-muted">{g.type === "many" ? (g.required ? "Choose at least 1" : "Optional · pick any") : g.required ? "Choose 1" : "Optional"}</span>
            </p>
            <div className={`mt-2 grid gap-2 ${wide ? "" : live.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
              {live.map((c) => {
                const on = sel.includes(c.id);
                return (
                  <button key={c.id} type="button" role={g.type === "one" ? "radio" : "checkbox"} aria-checked={on} onClick={() => toggle(c.id)} className={`${option(on)} ${wide ? "flex items-center justify-between text-left" : ""}`}>
                    <span className="flex items-center gap-2">
                      {wide && (
                        <span className={`flex h-4 w-4 shrink-0 items-center justify-center border ${g.type === "one" ? "rounded-full" : "rounded"} ${on ? "border-maroon bg-maroon text-white" : "border-ink/30"}`}>
                          {on && <Check size={11} strokeWidth={3.5} />}
                        </span>
                      )}
                      {c.label}
                    </span>
                    {c.price > 0 && (
                      <span className="text-xs text-muted">
                        +{inr(c.price)}
                        {perKg ? "/kg" : ""}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** A required "pick any" group with nothing picked blocks the button. */
const missing = (groups: OptionGroup[], picks: Picks) => visibleGroups(groups).find((g) => g.required && !(picks[g.id] ?? []).length);

const PORTIONS: { p: Portion; l: string; hint: string }[] = [
  { p: "qtr", l: "Quarter", hint: "A small bowl, good for 1" },
  { p: "half", l: "Half plate", hint: "Good for 1–2" },
  { p: "full", l: "Full plate", hint: "Good for 2–3" },
];

export function DishSheet({ dish, onClose, onAdd }: { dish: Dish; onClose: () => void; onAdd: (portion: Portion, qty: number, picks: Picks) => void }) {
  const [portion, setPortion] = useState<Portion>("full");
  const [qty, setQty] = useState(1);
  const [picks, setPicks] = useState<Picks>(() => defaultPicks(dish.options));
  const unit = dishPrice(dish, portion) + resolvePicks(dish.options, picks).extra;
  const portions = PORTIONS.filter((x) => (x.p === "qtr" ? dish.priceQtr : x.p === "half" ? dish.priceHalf : true));
  const need = missing(dish.options, picks);
  return (
    <Sheet
      title={dish.name}
      sub={dish.description}
      image={dish.image}
      onClose={onClose}
      footer={
        <div className="flex items-center gap-3">
          <Qty q={qty} onChange={setQty} />
          <button disabled={!!need} onClick={() => onAdd(portion, qty, picks)} className="h-11 flex-1 rounded-xl bg-maroon font-bold text-white transition-colors hover:bg-maroon-deep disabled:opacity-50">
            {need ? `Choose ${need.name.toLowerCase()}` : `Add item · ${inr(unit * qty)}`}
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {portions.length > 1 && (
          <div>
            <p className="text-sm font-bold">Portion</p>
            <div className="mt-2 grid gap-2">
              {portions.map((x) => (
                <button key={x.p} onClick={() => setPortion(x.p)} className={`flex justify-between text-left ${option(portion === x.p)}`}>
                  <span>
                    {x.l} <span className="block text-[0.6875rem] font-medium text-muted">{x.hint}</span>
                  </span>
                  {inr(dishPrice(dish, x.p))}
                </button>
              ))}
            </div>
          </div>
        )}
        <Options groups={dish.options} picks={picks} setPicks={setPicks} perKg={false} />
      </div>
    </Sheet>
  );
}

export function CutSheet({ cut, onClose, onAdd }: { cut: Cut; onClose: () => void; onAdd: (l: { weight: number; picks: Picks }) => void }) {
  const [weight, setWeight] = useState(cut.weights.includes(1) ? 1 : cut.weights[0]);
  const [picks, setPicks] = useState<Picks>(() => defaultPicks(cut.options));
  const perKg = cut.rate + resolvePicks(cut.options, picks).extra;
  const need = missing(cut.options, picks);
  return (
    <Sheet
      title={cut.name}
      sub={`${inr(cut.rate)}/kg today${cut.description ? ` · ${cut.description}` : ""}`}
      image={cut.image}
      onClose={onClose}
      footer={
        <button disabled={!!need} onClick={() => onAdd({ weight, picks })} className="h-12 w-full rounded-xl bg-maroon font-bold text-white transition-colors hover:bg-maroon-deep disabled:opacity-50">
          {need ? `Choose ${need.name.toLowerCase()}` : `Add ${kgLabel(weight)} · ${inr(Math.round(perKg * weight))}`}
        </button>
      }
    >
      <div className="space-y-5">
        {cut.weights.length > 1 && (
          <div>
            <p className="text-sm font-bold">Weight</p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {cut.weights.map((w) => (
                <button key={w} onClick={() => setWeight(w)} className={option(weight === w)}>
                  {kgLabel(w)}
                </button>
              ))}
            </div>
          </div>
        )}
        <Options groups={cut.options} picks={picks} setPicks={setPicks} perKg />
        <p className="flex items-start gap-2 rounded-xl bg-haldi/25 px-3 py-2.5 text-xs font-semibold text-[#6b4f10]">
          <Snowflake size={14} className="mt-0.5 shrink-0" />
          {cut.section === "marinated" ? "Marinated in-house, packed chilled. Cook within 24 hours." : "Cut when you order and packed chilled."}
          {cut.bestFor ? ` Best for ${cut.bestFor.toLowerCase()}.` : ""}
        </p>
      </div>
    </Sheet>
  );
}
