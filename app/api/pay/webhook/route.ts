import { json } from "@/lib/server/http";
import { markPaid } from "@/lib/server/orders";
import { verifyWebhook } from "@/lib/server/payments";
import { store } from "@/lib/server/store";

/**
 * POST /api/pay/webhook — Razorpay → us, as a backup to the browser callback
 * (e.g. the customer closed the tab after paying). Set RAZORPAY_WEBHOOK_SECRET
 * and subscribe to "payment.captured" in the Razorpay dashboard.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-razorpay-signature") ?? "")) return json({ ok: false }, 401);
  try {
    const ev = JSON.parse(raw);
    if (ev?.event === "payment.captured" || ev?.event === "order.paid") {
      const p = ev.payload?.payment?.entity;
      const orderId = p?.notes?.orderId ?? ev.payload?.order?.entity?.notes?.orderId;
      if (typeof orderId === "string") {
        const o = await store().getOrder(orderId);
        // Only trust it if it matches the Razorpay order we created and the full amount was paid.
        if (o && o.payment.providerOrderId === p?.order_id && p?.amount === Math.round(o.total * 100)) await markPaid(o.id, p.id, p.order_id);
      }
    }
  } catch (e) {
    console.error("[webhook]", e);
  }
  return json({ ok: true });
}
