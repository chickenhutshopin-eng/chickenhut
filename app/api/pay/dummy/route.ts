import { randomBytes } from "crypto";
import { body, fail, json, safe } from "@/lib/server/http";
import { sameOrigin } from "@/lib/server/auth";
import { markFailed, markPaid, orderForCustomer, publicOrder } from "@/lib/server/orders";
import { provider } from "@/lib/server/payments";

/**
 * POST /api/pay/dummy { id, token, outcome } — the test payment screen.
 * Switched off automatically once real Razorpay keys are set.
 */
export const POST = (req: Request) =>
  safe(async () => {
    if (provider() !== "dummy") return fail("Test payments are off: real payments are enabled.", 403);
    if (!(await sameOrigin())) return fail("Bad origin.", 403);
    const b = await body(req);
    const o = await orderForCustomer(b?.id, b?.token);
    if (!o) return fail("Order not found.", 404);
    if (b?.outcome === "failure") {
      await markFailed(o.id);
      return json({ ok: false, error: "Payment failed (test). Try again or choose cash on delivery." });
    }
    const paid = await markPaid(o.id, `TEST-${randomBytes(4).toString("hex").toUpperCase()}`);
    return json({ ok: true, order: paid && publicOrder(paid) });
  });
