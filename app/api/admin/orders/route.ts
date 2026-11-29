import { guardAdmin, json, safe } from "@/lib/server/http";
import { publicOrder } from "@/lib/server/orders";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** GET /api/admin/orders?days=7 — recent orders, newest first. */
export const GET = (req: Request) =>
  safe(async () => {
    const no = await guardAdmin(false);
    if (no) return no;
    const days = Math.min(90, Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 7));
    const orders = await store().listOrders({ since: Date.now() - days * 86400000, limit: 500 });
    return json({ ok: true, orders: orders.map(publicOrder), now: Date.now() });
  });
