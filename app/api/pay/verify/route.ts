import { body, fail, json, safe } from "@/lib/server/http";
import { sameOrigin } from "@/lib/server/auth";
import { markPaid, orderForCustomer, publicOrder } from "@/lib/server/orders";
import { provider, verifyCheckout } from "@/lib/server/payments";

/** POST /api/pay/verify — check Razorpay Checkout's signature, then mark the order paid. */
export const POST = (req: Request) =>
  safe(async () => {
    if (provider() !== "razorpay") return fail("Online payments aren't set up.", 400);
    if (!(await sameOrigin())) return fail("Bad origin.", 403);
    const b = await body(req);
    const o = await orderForCustomer(b?.id, b?.token);
    if (!o) return fail("Order not found.", 404);
    const rzpOrder = String(b?.razorpay_order_id ?? "");
    const payId = String(b?.razorpay_payment_id ?? "");
    const sig = String(b?.razorpay_signature ?? "");
    if (!o.payment.providerOrderId || rzpOrder !== o.payment.providerOrderId || !verifyCheckout(rzpOrder, payId, sig)) {
      return fail("We couldn't confirm this payment. If money was taken, it will be matched automatically or refunded.", 400);
    }
    const paid = await markPaid(o.id, payId, rzpOrder);
    return json({ ok: true, order: paid && publicOrder(paid) });
  });
