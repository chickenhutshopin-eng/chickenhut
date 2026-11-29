import { fail, json, safe } from "@/lib/server/http";
import { orderForCustomer, publicOrder } from "@/lib/server/orders";

export const dynamic = "force-dynamic";

/** GET /api/orders/:id?t=token — the customer's own order (for tracking). */
export const GET = (req: Request, ctx: { params: Promise<{ id: string }> }) =>
  safe(async () => {
    const { id } = await ctx.params;
    const o = await orderForCustomer(id, new URL(req.url).searchParams.get("t"));
    if (!o) return fail("Order not found.", 404);
    return json({ ok: true, order: publicOrder(o) });
  });
