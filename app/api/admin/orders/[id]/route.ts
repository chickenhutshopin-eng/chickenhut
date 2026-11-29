import { body, fail, guardAdmin, json, safe } from "@/lib/server/http";
import { nextStatuses, publicOrder } from "@/lib/server/orders";
import { store } from "@/lib/server/store";
import type { OrderStatus } from "@/lib/types";

/**
 * PATCH /api/admin/orders/:id
 *   { action: "status", status, note? }   move the order along
 *   { action: "cashReceived" }            mark a cash order as paid
 */
export const PATCH = (req: Request, ctx: { params: Promise<{ id: string }> }) =>
  safe(async () => {
    const no = await guardAdmin();
    if (no) return no;
    const { id } = await ctx.params;
    const b = await body(req);
    const o = await store().getOrder(id);
    if (!o || !b) return fail("Order not found.", 404);
    const now = Date.now();
    const note = typeof b.note === "string" ? b.note.trim().slice(0, 200) : undefined;

    if (b.action === "status") {
      const to = b.status as OrderStatus;
      if (!nextStatuses[o.status]?.includes(to)) return fail(`Can't move a "${o.status}" order to "${String(to)}".`);
      const u = await store().updateOrder(id, { ifStatus: [o.status], set: { status: to }, push: { status: to, at: now, ...(note ? { note } : {}) } });
      if (!u) return fail("The order changed meanwhile. Refresh and try again.", 409);
      return json({ ok: true, order: publicOrder(u) });
    }
    if (b.action === "cashReceived") {
      const u = await store().updateOrder(id, { ifPayment: ["cod"], set: { payment: { status: "paid", reference: "Cash", paidAt: now } as never } });
      if (!u) return fail("Only cash orders can be marked as paid.");
      return json({ ok: true, order: publicOrder(u) });
    }
    return fail("Unknown action.");
  });
