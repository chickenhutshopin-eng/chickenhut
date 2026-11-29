/*
 * PAYMENTS — SERVER ONLY.
 * With RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET set, real Razorpay payments are
 * used. Without them a dummy payment screen stands in (for testing) — and the
 * dummy endpoint refuses to run as soon as real keys exist.
 */

import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

export type Provider = "razorpay" | "dummy";

export const provider = (): Provider => (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET ? "razorpay" : "dummy");

const safeEqualHex = (a: string, b: string) => {
  const x = Buffer.from(a, "utf8");
  const y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Create a Razorpay order for `amount` rupees. */
export async function createRazorpayOrder(amount: number, receipt: string, orderId: string): Promise<{ id: string; amount: number; currency: string }> {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const r = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: Math.round(amount * 100), currency: "INR", receipt, notes: { orderId } }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Razorpay order failed (${r.status})`);
  return r.json();
}

/** The signature Razorpay Checkout returns: HMAC-SHA256(order_id|payment_id, key secret). */
export function verifyCheckout(rzpOrderId: string, paymentId: string, signature: string) {
  const want = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`${rzpOrderId}|${paymentId}`).digest("hex");
  return safeEqualHex(want, signature);
}

/** Webhook signature: HMAC-SHA256(raw body, webhook secret). */
export function verifyWebhook(rawBody: string, signature: string) {
  const s = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!s) return false;
  const want = createHmac("sha256", s).update(rawBody).digest("hex");
  return safeEqualHex(want, signature);
}
