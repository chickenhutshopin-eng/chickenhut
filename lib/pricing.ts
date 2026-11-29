/*
 * Prices — one function used by the browser (to show the bill) and the
 * server (to charge it). The server always recalculates from the database,
 * so nothing the browser sends can change what an order costs.
 */

import { resolvePicks } from "@/lib/options";
import type { CartLine, Catalog, Dish, OrderItem, Portion } from "@/lib/types";

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const portionLabel: Record<Portion, string> = { qtr: "Quarter", half: "Half plate", full: "Full plate" };
/** Price of a dish for a portion (falls back to full). */
export const dishPrice = (d: Dish, p: Portion) => (p === "qtr" && d.priceQtr ? d.priceQtr : p === "half" && d.priceHalf ? d.priceHalf : d.price);
/** Cheapest way to buy a dish ("from ₹…"). */
export const fromPrice = (d: Dish) => d.priceQtr ?? d.priceHalf ?? d.price;
export const kgLabel = (w: number) => (w < 1 ? `${Math.round(w * 1000)} g` : `${w} kg`);

export type Bill = {
  items: OrderItem[];
  foodTotal: number;
  meatTotal: number;
  subtotal: number;
  deliveryFee: number;
  packingFee: number;
  tax: number;
  discount: number;
  coupon: string | null;
  couponMessage: string | null;
  total: number;
  /** Lines that couldn't be priced (removed or sold out). */
  dropped: number;
  count: number;
};

export function priceCart(lines: CartLine[], cat: Catalog, opts: { mode: "delivery" | "pickup"; coupon?: string | null }): Bill {
  const s = cat.settings;
  const items: OrderItem[] = [];
  let dropped = 0;
  for (const l of lines) {
    const qty = Math.max(1, Math.min(20, Math.floor(l.qty)));
    if (l.kind === "dish") {
      const d = cat.dishes.find((x) => x.id === l.id && x.available);
      if (!d) {
        dropped++;
        continue;
      }
      const portion = l.portion === "qtr" && d.priceQtr ? "qtr" : l.portion === "half" && d.priceHalf ? "half" : "full";
      const o = resolvePicks(d.options, l.picks);
      const unit = dishPrice(d, portion) + o.extra;
      items.push({ kind: "dish", id: d.id, name: d.name, portion, options: o.options, qty, unitPrice: unit, total: unit * qty, ...(d.meat === "veg" ? { veg: true } : {}) });
    } else {
      const c = cat.cuts.find((x) => x.id === l.id && x.available);
      if (!c || !c.weights.includes(l.weight)) {
        dropped++;
        continue;
      }
      // Option prices on meat are per kg.
      const o = resolvePicks(c.options, l.picks);
      const unit = Math.round((c.rate + o.extra) * l.weight);
      items.push({
        kind: "cut",
        id: c.id,
        name: c.name,
        weight: l.weight,
        options: o.options,
        qty,
        unitPrice: unit,
        total: unit * qty,
      });
    }
  }
  const foodTotal = items.filter((i) => i.kind === "dish").reduce((a, i) => a + i.total, 0);
  const meatTotal = items.filter((i) => i.kind === "cut").reduce((a, i) => a + i.total, 0);
  const subtotal = foodTotal + meatTotal;
  const deliveryFee = opts.mode === "delivery" && subtotal > 0 && subtotal < s.freeDeliveryAbove ? s.deliveryFee : 0;
  const packingFee = meatTotal > 0 ? s.packingFee : 0;
  const tax = Math.round((foodTotal * s.foodTaxPercent) / 100);

  let discount = 0;
  let coupon: string | null = null;
  let couponMessage: string | null = null;
  const code = opts.coupon?.trim().toUpperCase();
  if (code) {
    const c = s.coupons.find((x) => x.active && x.code.toUpperCase() === code);
    if (!c) couponMessage = "That code isn't valid.";
    else if (subtotal < c.minOrder) couponMessage = `Add ${inr(c.minOrder - subtotal)} more to use ${c.code}.`;
    else {
      discount = c.type === "flat" ? c.value : Math.round((subtotal * c.value) / 100);
      if (c.maxDiscount > 0) discount = Math.min(discount, c.maxDiscount);
      discount = Math.min(discount, subtotal);
      coupon = c.code;
      couponMessage = `${c.code} applied: you save ${inr(discount)}.`;
    }
  }
  const total = Math.max(0, subtotal + deliveryFee + packingFee + tax - discount);
  return { items, foodTotal, meatTotal, subtotal, deliveryFee, packingFee, tax, discount, coupon, couponMessage, total, dropped, count: items.reduce((a, i) => a + i.qty, 0) };
}

/** Human description of a line, e.g. "Full plate · Raita" or "1 kg · Medium · Skinless". */
export function itemDetail(i: OrderItem) {
  const base = i.kind === "dish" ? portionLabel[i.portion] ?? "Full plate" : kgLabel(i.weight);
  return [base, ...(i.options ?? []).map((o) => o.choice)].join(" · ");
}

export const statusLabel: Record<string, string> = {
  awaiting_payment: "Awaiting payment",
  placed: "Order placed",
  accepted: "Accepted",
  preparing: "Cutting & cooking",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
