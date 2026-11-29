/*
 * ORDERS — SERVER ONLY. Creating, paying and moving orders along.
 */

import "server-only";
import { randomBytes, timingSafeEqual } from "crypto";
import { priceCart } from "@/lib/pricing";
import { provider } from "@/lib/server/payments";
import { store } from "@/lib/server/store";
import type { CartLine, Order, OrderStatus, Picks, PublicOrder } from "@/lib/types";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Indian mobile → "+91XXXXXXXXXX", or null. */
export function readPhone(v: unknown) {
  const d = typeof v === "string" ? v.replace(/\D/g, "") : "";
  const ten = d.length === 12 && d.startsWith("91") ? d.slice(2) : d.length === 11 && d.startsWith("0") ? d.slice(1) : d;
  return /^[6-9]\d{9}$/.test(ten) ? `+91${ten}` : null;
}

/** { groupId: [choiceId…] } from the browser, size-limited. */
function readPicks(v: unknown): Picks | undefined {
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const out: Picks = {};
  for (const [k, ids] of Object.entries(v).slice(0, 10)) {
    if (!/^[\w-]{1,40}$/.test(k) || !Array.isArray(ids)) continue;
    out[k] = ids.filter((x): x is string => typeof x === "string" && x.length <= 40).slice(0, 15);
  }
  return out;
}

export function readCart(v: unknown): CartLine[] {
  if (!Array.isArray(v)) return [];
  const out: CartLine[] = [];
  for (const raw of v.slice(0, 40)) {
    if (!raw || typeof raw !== "object") continue;
    const x = raw as Record<string, unknown>;
    const id = str(x.id, 60);
    const qty = typeof x.qty === "number" && Number.isFinite(x.qty) ? Math.max(1, Math.min(20, Math.floor(x.qty))) : 1;
    if (!id) continue;
    const picks = readPicks(x.picks);
    if (x.kind === "dish") out.push({ kind: "dish", id, portion: x.portion === "qtr" ? "qtr" : x.portion === "half" ? "half" : "full", picks, qty });
    else if (x.kind === "cut" && typeof x.weight === "number" && Number.isFinite(x.weight))
      out.push({ kind: "cut", id, weight: x.weight, picks, qty });
  }
  return out;
}

export const publicOrder = (o: Order): PublicOrder => {
  const { token, ...rest } = o;
  void token;
  return rest;
};

export function tokenMatches(o: Order, token: unknown) {
  if (typeof token !== "string") return false;
  const a = Buffer.from(o.token);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The order if the tracking token is right, else null. */
export async function orderForCustomer(id: unknown, token: unknown) {
  if (typeof id !== "string" || !/^[a-z0-9]{8,20}$/.test(id)) return null;
  const o = await store().getOrder(id);
  return o && tokenMatches(o, token) ? o : null;
}

export type NewOrderResult = { ok: true; order: Order } | { ok: false; error: string; field?: string };

export async function createOrder(body: Record<string, unknown>): Promise<NewOrderResult> {
  const cat = await store().getCatalog();
  const s = cat.settings;
  if (!s.open) return { ok: false, error: s.closedMessage || "We're closed right now." };

  const mode = body.mode === "pickup" ? "pickup" : "delivery";
  if (mode === "delivery" && !s.deliveryEnabled) return { ok: false, error: "Delivery is paused right now. Choose pickup." };
  if (mode === "pickup" && !s.pickupEnabled) return { ok: false, error: "Pickup is paused right now." };

  const c = (body.customer ?? {}) as Record<string, unknown>;
  const name = str(c.name, 60);
  const phone = readPhone(c.phone);
  const address = str(c.address, 300);
  const landmark = str(c.landmark, 120);
  if (name.length < 2) return { ok: false, error: "Please enter your name.", field: "name" };
  if (!phone) return { ok: false, error: "Enter a valid 10-digit mobile number.", field: "phone" };
  if (mode === "delivery" && address.length < 8) return { ok: false, error: "Please enter your full delivery address.", field: "address" };

  const slot = s.slots.includes(str(body.slot, 60)) ? str(body.slot, 60) : s.slots[0] ?? "As soon as possible";
  const method = body.payment === "cod" ? "cod" : "online";
  if (method === "cod" && !s.codEnabled) return { ok: false, error: "Cash on delivery isn't available right now." };

  const lines = readCart(body.items);
  const bill = priceCart(lines, cat, { mode, coupon: str(body.coupon, 30) || null });
  if (bill.dropped) return { ok: false, error: "Some items in your cart are no longer available. We've refreshed it — please check and try again.", field: "cart" };
  if (!bill.items.length) return { ok: false, error: "Your cart is empty.", field: "cart" };
  if (bill.subtotal < s.minOrder) return { ok: false, error: `The minimum order is ₹${s.minOrder}.`, field: "cart" };
  if (str(body.coupon, 30) && !bill.coupon) return { ok: false, error: bill.couponMessage ?? "That code isn't valid.", field: "coupon" };

  const now = Date.now();
  const number = await store().nextOrderNumber();
  const status: OrderStatus = method === "cod" ? "placed" : "awaiting_payment";
  const order: Order = {
    id: randomBytes(8).toString("hex").slice(0, 12),
    token: randomBytes(18).toString("base64url"),
    number,
    createdAt: now,
    updatedAt: now,
    customer: { name, phone, address: mode === "delivery" ? address : "", landmark: mode === "delivery" ? landmark : "" },
    mode,
    slot,
    notes: str(body.notes, 300),
    items: bill.items,
    foodTotal: bill.foodTotal,
    meatTotal: bill.meatTotal,
    subtotal: bill.subtotal,
    deliveryFee: bill.deliveryFee,
    packingFee: bill.packingFee,
    tax: bill.tax,
    discount: bill.discount,
    coupon: bill.coupon,
    total: bill.total,
    payment: method === "cod" ? { method: "cod", status: "cod", provider: "cash" } : { method: "online", status: "pending", provider: provider() },
    status,
    history: [{ status, at: now }],
  };
  await store().insertOrder(order);
  return { ok: true, order };
}

/** Mark an online order paid (idempotent: a second call returns the paid order). */
export async function markPaid(id: string, reference: string, providerOrderId?: string) {
  const now = Date.now();
  const updated = await store().updateOrder(id, {
    ifStatus: ["awaiting_payment"],
    ifPayment: ["pending", "failed"],
    set: { status: "placed", payment: { status: "paid", reference, paidAt: now, ...(providerOrderId ? { providerOrderId } : {}) } as never },
    push: { status: "placed", at: now, note: "Paid online" },
  });
  return updated ?? (await store().getOrder(id));
}

export async function markFailed(id: string) {
  return store().updateOrder(id, { ifStatus: ["awaiting_payment"], ifPayment: ["pending"], set: { payment: { status: "failed" } as never } });
}

/** What the admin can move an order to next. */
export const nextStatuses: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ["cancelled"],
  placed: ["accepted", "cancelled"],
  accepted: ["preparing", "cancelled"],
  preparing: ["ready", "out_for_delivery", "cancelled"],
  ready: ["out_for_delivery", "delivered", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};
