/*
 * Item options (skin, piece size, extras…) — shared by the browser and the
 * server so the price shown is the price charged.
 */

import type { Cut, Dish, OptionGroup, PickedOption, Picks } from "@/lib/types";

/** Groups the customer actually sees: switched on, with something in stock. */
export const visibleGroups = (groups: OptionGroup[] | undefined) => (groups ?? []).filter((g) => g.enabled && g.choices.some((c) => c.available));

const firstChoice = (g: OptionGroup) => {
  const live = g.choices.filter((c) => c.available);
  return live.find((c) => c.id === g.def) ?? live[0];
};

/** The starting selection for a picker. */
export function defaultPicks(groups: OptionGroup[] | undefined): Picks {
  const out: Picks = {};
  for (const g of visibleGroups(groups)) out[g.id] = g.type === "one" && (g.required || g.def) ? [firstChoice(g)!.id] : [];
  return out;
}

/**
 * Turn what the customer picked into the options saved on the order.
 * Unknown or sold-out choices are dropped; a required "pick one" group falls
 * back to its default. `extra` is the added ₹ per unit (per kg for meat).
 */
export function resolvePicks(groups: OptionGroup[] | undefined, picks: Picks | undefined): { options: PickedOption[]; extra: number; picks: Picks } {
  const options: PickedOption[] = [];
  const clean: Picks = {};
  let extra = 0;
  for (const g of visibleGroups(groups)) {
    const live = g.choices.filter((c) => c.available);
    const asked = picks && Object.prototype.hasOwnProperty.call(picks, g.id) ? picks[g.id] : undefined;
    let chosen = live.filter((c) => asked?.includes(c.id));
    if (g.type === "one") chosen = chosen.slice(0, 1);
    if (!chosen.length && (asked === undefined ? g.type === "one" && (g.required || g.def) : g.required)) chosen = g.type === "one" ? [firstChoice(g)!] : [];
    if (!chosen.length && g.required && g.type === "many") chosen = [firstChoice(g)!];
    clean[g.id] = chosen.map((c) => c.id);
    for (const c of chosen) {
      options.push({ group: g.name, choice: c.label, price: c.price });
      extra += c.price;
    }
  }
  return { options, extra, picks: clean };
}

/** A stable key so the same item with the same choices stacks in the cart. */
export const picksKey = (p: Picks | undefined) =>
  Object.keys(p ?? {})
    .sort()
    .map((k) => `${k}:${[...(p![k] ?? [])].sort().join(",")}`)
    .join("|");

/** Does picking need the bottom sheet? */
export const needsPicker = (item: Dish | Cut) => ("price" in item ? !!(item.priceHalf || item.priceQtr) : item.weights.length > 1) || visibleGroups(item.options).length > 0;

/* ───────── Building blocks for the seed and the admin ───────── */

export const choice = (label: string, price = 0) => ({ id: slug(label), label, price, available: true });
export const group = (name: string, choices: ReturnType<typeof choice>[], o: Partial<Omit<OptionGroup, "name" | "choices">> = {}): OptionGroup => ({
  id: o.id ?? slug(name),
  name,
  type: o.type ?? "one",
  required: o.required ?? (o.type ?? "one") === "one",
  def: o.def,
  enabled: o.enabled ?? true,
  choices,
});
export function slug(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 40) || "x"
  );
}

/** Ready-made groups offered in the item editor (editable in Settings). */
export const starterTemplates: OptionGroup[] = [
  group("Skin", [choice("Skinless"), choice("With skin")]),
  group("Piece size", [choice("Small"), choice("Medium"), choice("Large")], { def: "medium" }),
  group("Cleaning", [choice("Washed & cleaned"), choice("Uncleaned")]),
  group("Boneless cut", [choice("Cubes"), choice("Strips"), choice("Whole")]),
  group("Spice level", [choice("Mild"), choice("Regular"), choice("Extra hot")], { def: "regular" }),
  group("Extras", [choice("Raita", 30), choice("Extra gravy", 40), choice("Butter naan", 50)], { type: "many", required: false }),
];

/** Items saved before options existed (sizes / skinOption) → option groups. */
export function upgradeCut(c: Cut & { sizes?: string[]; skinOption?: boolean }): Cut {
  if (Array.isArray(c.options)) return c;
  const { sizes = [], skinOption = false, ...rest } = c;
  const options: OptionGroup[] = [];
  if (sizes.length) options.push(group(sizes.includes("Fine") ? "Mince" : "Piece size", sizes.map((x) => choice(x)), { id: "size" }));
  if (skinOption) options.push(group("Skin", [choice("Skinless"), choice("With skin")], { id: "skin" }));
  return { ...rest, options };
}
export const upgradeDish = (d: Dish): Dish => ({ ...d, options: Array.isArray(d.options) ? d.options : [], priceQtr: d.priceQtr ?? null });
