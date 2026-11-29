import { body, fail, guardAdmin, json, safe } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { readDish } from "@/lib/server/validate";

/** POST /api/admin/dishes { dish } — add or update a dish (with id = update). */
export const POST = (req: Request) =>
  safe(async () => {
    const no = await guardAdmin();
    if (no) return no;
    const b = await body(req);
    const raw = (b?.dish ?? {}) as Record<string, unknown>;
    const cat = await store().getCatalog();
    const existing = typeof raw.id === "string" ? cat.dishes.find((d) => d.id === raw.id) : undefined;
    if (typeof raw.id === "string" && raw.id && !existing) return fail("That dish no longer exists.", 404);
    const { dish, error } = readDish(raw, existing);
    if (!dish) return fail(error ?? "Check the details.");
    await store().saveDish(dish);
    return json({ ok: true, dish });
  });

/** DELETE /api/admin/dishes?id= */
export const DELETE = (req: Request) =>
  safe(async () => {
    const no = await guardAdmin();
    if (no) return no;
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return fail("Missing id.");
    await store().deleteDish(id);
    return json({ ok: true });
  });
