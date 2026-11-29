import { body, fail, json, safe } from "@/lib/server/http";
import { sameOrigin } from "@/lib/server/auth";
import { orderForCustomer, publicOrder } from "@/lib/server/orders";
import { store } from "@/lib/server/store";

/** POST /api/pay/cod { id, token } — switch an unpaid online order to cash on delivery. */
export const POST = (req: Request) =>
  safe(async () => {
    if (!(await sameOrigin())) return fail("Bad origin.", 403);
    const b = await body(req);
    const o = await orderForCustomer(b?.id, b?.token);
    if (!o) return fail("Order not found.", 404);
    const { settings } = await store().getCatalog();
    if (!settings.codEnabled) return fail("Cash on delivery isn't available right now.");
    const now = Date.now();
    const u = await store().updateOrder(o.id, {
      ifStatus: ["awaiting_payment"],
      ifPayment: ["pending", "failed"],
      set: { status: "placed", payment: { method: "cod", status: "cod", provider: "cash" } as never },
      push: { status: "placed", at: now, note: "Switched to cash on delivery" },
    });
    if (!u) return fail("This order can't be changed now.");
    return json({ ok: true, order: publicOrder(u) });
  });
