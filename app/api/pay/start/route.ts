import { body, fail, json, safe } from "@/lib/server/http";
import { sameOrigin } from "@/lib/server/auth";
import { orderForCustomer } from "@/lib/server/orders";
import { createRazorpayOrder, provider } from "@/lib/server/payments";
import { store } from "@/lib/server/store";

/** POST /api/pay/start { id, token } — begin paying for an order. */
export const POST = (req: Request) =>
  safe(async () => {
    if (!(await sameOrigin())) return fail("Bad origin.", 403);
    const b = await body(req);
    const o = await orderForCustomer(b?.id, b?.token);
    if (!o) return fail("Order not found.", 404);
    if (o.payment.status === "paid") return json({ ok: true, paid: true });
    if (o.status !== "awaiting_payment") return fail("This order doesn't need an online payment.");

    if (provider() === "dummy") return json({ ok: true, provider: "dummy", amount: o.total });

    // Reuse the Razorpay order if one was already made for this order.
    let rzpId = o.payment.providerOrderId;
    if (!rzpId) {
      const r = await createRazorpayOrder(o.total, `CH-${o.number}`, o.id);
      rzpId = r.id;
      await store().updateOrder(o.id, { set: { payment: { providerOrderId: rzpId, provider: "razorpay" } as never } });
    }
    return json({
      ok: true,
      provider: "razorpay",
      keyId: process.env.RAZORPAY_KEY_ID,
      providerOrderId: rzpId,
      amount: Math.round(o.total * 100),
      currency: "INR",
      prefill: { name: o.customer.name, contact: o.customer.phone },
      description: `Order #${o.number}`,
    });
  });
