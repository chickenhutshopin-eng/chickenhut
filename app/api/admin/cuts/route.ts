import { body, fail, guardAdmin, json, safe } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { readCut } from "@/lib/server/validate";

/** POST /api/admin/cuts { cut } — add or update a meat cut. */
export const POST = (req: Request) =>
  safe(async () => {
    const no = await guardAdmin();
    if (no) return no;
    const b = await body(req);
    const raw = (b?.cut ?? {}) as Record<string, unknown>;
    const cat = await store().getCatalog();
    const existing = typeof raw.id === "string" ? cat.cuts.find((c) => c.id === raw.id) : undefined;
    if (typeof raw.id === "string" && raw.id && !existing) return fail("That item no longer exists.", 404);
    const { cut, error } = readCut(raw, existing);
    if (!cut) return fail(error ?? "Check the details.");
    await store().saveCut(cut);
    if (!existing || existing.rate !== cut.rate) await store().saveSettings({ ...cat.settings, ratesUpdatedAt: Date.now() });
    return json({ ok: true, cut });
  });

/** DELETE /api/admin/cuts?id= */
export const DELETE = (req: Request) =>
  safe(async () => {
    const no = await guardAdmin();
    if (no) return no;
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return fail("Missing id.");
    await store().deleteCut(id);
    return json({ ok: true });
  });
