import { body, fail, json, safe } from "@/lib/server/http";
import { clientIp, sameOrigin } from "@/lib/server/auth";
import { allow, hit } from "@/lib/server/limit";
import { createOrder, publicOrder } from "@/lib/server/orders";

/** POST /api/orders — place an order. Prices are recalculated here from the database. */
export const POST = (req: Request) =>
  safe(async () => {
    if (!(await sameOrigin())) return fail("Bad origin.", 403);
    const ip = await clientIp();
    // Many customers can share one mobile-network IP, so limits are generous:
    // 20 placed orders and 60 attempts per IP per 10 minutes.
    if (!allow(`attempt:${ip}`, 60, 10 * 60_000) || !allow(`order:${ip}`, 20, 10 * 60_000, false)) return fail("Too many orders from this connection. Please wait a few minutes or call us.", 429);
    const b = await body(req);
    if (!b) return fail("Bad request.");
    const r = await createOrder(b);
    if (!r.ok) return fail(r.error, 400, { field: r.field });
    hit(`order:${ip}`);
    return json({ ok: true, order: publicOrder(r.order), token: r.order.token });
  });
