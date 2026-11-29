/* Checking what the admin dashboard sends — SERVER ONLY. */

import "server-only";
import { slug } from "@/lib/options";
import type { Coupon, Cut, CutSection, Dish, OptionGroup, ReceiptSettings, Settings, SiteContent } from "@/lib/types";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown, lo: number, hi: number, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);
const int = (v: unknown, lo: number, hi: number, fallback: number) => Math.round(num(v, lo, hi, fallback));
const bool = (v: unknown, fallback = false) => (typeof v === "boolean" ? v : fallback);
const list = (v: unknown, max: number, len: number) => (Array.isArray(v) ? v.map((x) => str(x, len)).filter(Boolean).slice(0, max) : []);

/** Images: https links only (from the allowed image hosts, see next.config.mjs). */
const IMAGE_HOSTS = /^https:\/\/(images\.unsplash\.com|images\.pexels\.com|res\.cloudinary\.com|[a-z0-9-]+\.public\.blob\.vercel-storage\.com)\//;
const image = (v: unknown, fallback: string) => {
  const s = str(v, 600);
  if (!s) return ""; // cleared on purpose
  return IMAGE_HOSTS.test(s) ? s : fallback;
};

/** Option groups from the admin editor. Ids are kept stable so carts keep working. */
export function readOptions(v: unknown): OptionGroup[] {
  const out: OptionGroup[] = [];
  for (const raw of Array.isArray(v) ? v.slice(0, 8) : []) {
    const x = (raw ?? {}) as Record<string, unknown>;
    const name = str(x.name, 30);
    if (!name) continue;
    const choices: OptionGroup["choices"] = [];
    for (const rc of Array.isArray(x.choices) ? x.choices.slice(0, 15) : []) {
      const c = (rc ?? {}) as Record<string, unknown>;
      const label = str(c.label, 40);
      if (!label) continue;
      let id = typeof c.id === "string" && /^[\w-]{1,40}$/.test(c.id) ? c.id : slug(label);
      while (choices.some((y) => y.id === id)) id = `${id}-2`.slice(-40);
      choices.push({ id, label, price: int(c.price, 0, 5000, 0), available: bool(c.available, true) });
    }
    if (!choices.length) continue;
    let id = typeof x.id === "string" && /^[\w-]{1,40}$/.test(x.id) ? x.id : slug(name);
    while (out.some((y) => y.id === id)) id = `${id}-2`.slice(-40);
    const type = x.type === "many" ? "many" : "one";
    const def = typeof x.def === "string" && choices.some((c) => c.id === x.def) ? x.def : undefined;
    out.push({ id, name, type, required: bool(x.required, type === "one"), ...(def ? { def } : {}), enabled: bool(x.enabled, true), choices });
  }
  return out;
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 50) || "item";

export function readDish(v: unknown, existing?: Dish): { dish?: Dish; error?: string } {
  const x = (v ?? {}) as Record<string, unknown>;
  const name = str(x.name, 80);
  if (name.length < 2) return { error: "Give the dish a name." };
  const price = int(x.price, 0, 100000, -1);
  if (price <= 0) return { error: "Enter a price." };
  const opt = (v: unknown) => (v === null || v === "" || v === undefined ? null : int(v, 0, 100000, 0) || null);
  const half = opt(x.priceHalf);
  const qtr = opt(x.priceQtr);
  if (half !== null && half >= price) return { error: "The half-plate price should be less than the full price." };
  if (qtr !== null && qtr >= (half ?? price)) return { error: "The quarter price should be less than the half (or full) price." };
  const category = str(x.category, 40);
  if (!category) return { error: "Choose a category." };
  return {
    dish: {
      id: existing?.id ?? `${slugify(name)}-${Date.now().toString(36).slice(-4)}`,
      name,
      category,
      description: str(x.description, 300),
      priceQtr: qtr,
      priceHalf: half,
      price,
      spice: int(x.spice, 0, 3, 1) as Dish["spice"],
      meat: x.meat === "mutton" || x.meat === "fish" || x.meat === "veg" ? x.meat : "chicken",
      image: image(x.image, existing?.image ?? ""),
      options: readOptions(x.options),
      bestseller: bool(x.bestseller),
      available: bool(x.available, true),
      sort: int(x.sort, 0, 10000, existing?.sort ?? 999),
    },
  };
}

const SECTIONS: CutSection[] = ["chicken", "mutton", "fish", "marinated"];

export function readCut(v: unknown, existing?: Cut): { cut?: Cut; error?: string } {
  const x = (v ?? {}) as Record<string, unknown>;
  const name = str(x.name, 80);
  if (name.length < 2) return { error: "Give the cut a name." };
  const rate = int(x.rate, 0, 100000, -1);
  if (rate <= 0) return { error: "Enter today's rate per kg." };
  const weights = (Array.isArray(x.weights) ? x.weights : [])
    .map((w) => (typeof w === "number" && Number.isFinite(w) ? Math.round(w * 1000) / 1000 : NaN))
    .filter((w) => w >= 0.1 && w <= 20);
  const uniq = [...new Set(weights)].sort((a, b) => a - b).slice(0, 8);
  if (!uniq.length) return { error: "Add at least one weight option." };
  return {
    cut: {
      id: existing?.id ?? `${slugify(name)}-${Date.now().toString(36).slice(-4)}`,
      name,
      section: SECTIONS.includes(x.section as CutSection) ? (x.section as CutSection) : "chicken",
      rate,
      // A rate change keeps yesterday's price for the ▲/▼ on the board.
      prevRate: existing && existing.rate !== rate ? existing.rate : (existing?.prevRate ?? rate),
      description: str(x.description, 300),
      image: image(x.image, existing?.image ?? ""),
      weights: uniq,
      options: readOptions(x.options),
      bestFor: str(x.bestFor, 100),
      available: bool(x.available, true),
      sort: int(x.sort, 0, 10000, existing?.sort ?? 999),
    },
  };
}

function readCoupon(v: unknown): Coupon | null {
  const x = (v ?? {}) as Record<string, unknown>;
  const code = str(x.code, 20).toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length < 3) return null;
  const type = x.type === "percent" ? "percent" : "flat";
  return {
    code,
    type,
    value: int(x.value, 1, type === "percent" ? 90 : 100000, 10),
    minOrder: int(x.minOrder, 0, 100000, 0),
    maxDiscount: int(x.maxDiscount, 0, 100000, 0),
    active: bool(x.active, true),
  };
}

function readSite(v: unknown, cur: SiteContent): SiteContent {
  const x = (v ?? {}) as Record<string, unknown>;
  const t = (k: keyof SiteContent, max: number) => (typeof x[k] === "string" ? str(x[k], max) : (cur[k] as string));
  const pairs = <A extends string, B extends string>(arr: unknown, a: A, b: B, max: number) =>
    (Array.isArray(arr) ? arr : [])
      .map((r) => ({ [a]: str((r as Record<string, unknown>)?.[a], 60), [b]: str((r as Record<string, unknown>)?.[b], 300) }) as Record<A | B, string>)
      .filter((r) => r[a] && r[b])
      .slice(0, max);
  const sec = (x.sections ?? {}) as Record<string, unknown>;
  return {
    announcement: t("announcement", 160),
    tagline: t("tagline", 60) || cur.tagline,
    heroKicker: t("heroKicker", 60),
    heroTitle: t("heroTitle", 80) || cur.heroTitle,
    heroHighlight: t("heroHighlight", 80),
    heroText: t("heroText", 300),
    heroImage: x.heroImage === undefined ? cur.heroImage : image(x.heroImage, cur.heroImage),
    badge: t("badge", 60),
    heatEatImage: x.heatEatImage === undefined ? cur.heatEatImage : image(x.heatEatImage, cur.heatEatImage),
    storyTitle: t("storyTitle", 80),
    storyHighlight: t("storyHighlight", 80),
    storyImage: x.storyImage === undefined ? cur.storyImage : image(x.storyImage, cur.storyImage),
    promises: x.promises === undefined ? cur.promises : pairs(x.promises, "title", "text", 4),
    reviews: x.reviews === undefined ? cur.reviews : pairs(x.reviews, "name", "text", 9),
    sections: Object.fromEntries(Object.entries(cur.sections).map(([k, d]) => [k, bool(sec[k], d)])) as SiteContent["sections"],
  };
}

function readReceipt(v: unknown, cur: ReceiptSettings): ReceiptSettings {
  if (!v || typeof v !== "object") return cur;
  const x = v as Record<string, unknown>;
  const t = (k: keyof ReceiptSettings, max: number) => (typeof x[k] === "string" ? str(x[k], max) : (cur[k] as string));
  return {
    businessName: t("businessName", 60) || cur.businessName,
    legalName: t("legalName", 100),
    address: t("address", 240),
    phone: t("phone", 40),
    // GSTIN / FSSAI: capitals and digits only.
    gstin: t("gstin", 20).toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 15),
    fssai: t("fssai", 20).replace(/\D/g, "").slice(0, 14),
    billPrefix: t("billPrefix", 10).replace(/[^\w/-]/g, ""),
    gstSplit: bool(x.gstSplit, cur.gstSplit),
    sacCode: t("sacCode", 10).replace(/\D/g, ""),
    footer: t("footer", 240),
    paper: x.paper === "58mm" || x.paper === "A4" || x.paper === "80mm" ? x.paper : cur.paper,
    autoPrint: bool(x.autoPrint, cur.autoPrint),
    customerCopy: bool(x.customerCopy, cur.customerCopy),
  };
}

export function readSettings(v: unknown, cur: Settings): Settings {
  const x = (v ?? {}) as Record<string, unknown>;
  const coupons = (Array.isArray(x.coupons) ? x.coupons : []).map(readCoupon).filter((c): c is Coupon => !!c);
  const hours = (Array.isArray(x.hours) ? x.hours : [])
    .map((h) => ({ label: str((h as Record<string, unknown>)?.label, 40), time: str((h as Record<string, unknown>)?.time, 60) }))
    .filter((h) => h.label && h.time)
    .slice(0, 8);
  const categories = [...new Set(list(x.categories, 15, 40))];
  const slots = [...new Set(list(x.slots, 12, 40))];
  return {
    open: bool(x.open, cur.open),
    closedMessage: str(x.closedMessage, 200) || cur.closedMessage,
    phone: str(x.phone, 30),
    whatsapp: str(x.whatsapp, 30),
    address: str(x.address, 200),
    hours,
    categories: categories.length ? categories : cur.categories,
    deliveryEnabled: bool(x.deliveryEnabled, cur.deliveryEnabled),
    pickupEnabled: bool(x.pickupEnabled, cur.pickupEnabled),
    deliveryFee: int(x.deliveryFee, 0, 1000, cur.deliveryFee),
    freeDeliveryAbove: int(x.freeDeliveryAbove, 0, 100000, cur.freeDeliveryAbove),
    minOrder: int(x.minOrder, 0, 100000, cur.minOrder),
    packingFee: int(x.packingFee, 0, 500, cur.packingFee),
    foodTaxPercent: num(x.foodTaxPercent, 0, 28, cur.foodTaxPercent),
    slots: slots.length ? slots : cur.slots,
    coupons: coupons.filter((c, i) => coupons.findIndex((d) => d.code === c.code) === i),
    codEnabled: bool(x.codEnabled, cur.codEnabled),
    optionTemplates: x.optionTemplates === undefined ? cur.optionTemplates : readOptions(x.optionTemplates),
    site: readSite(x.site, cur.site),
    receipt: readReceipt(x.receipt, cur.receipt),
    ratesUpdatedAt: cur.ratesUpdatedAt,
  };
}
