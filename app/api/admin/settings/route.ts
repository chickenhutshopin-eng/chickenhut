import { body, fail, guardAdmin, json, safe } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { readSettings } from "@/lib/server/validate";

/** PUT /api/admin/settings { settings } */
export const PUT = (req: Request) =>
  safe(async () => {
    const no = await guardAdmin();
    if (no) return no;
    const b = await body(req);
    if (!b?.settings) return fail("Bad request.");
    const cur = (await store().getCatalog()).settings;
    // Pages send only what they edit (Settings or Website); the rest is kept.
    const patch = b.settings as Record<string, unknown>;
    const settings = readSettings({ ...cur, ...patch, site: { ...cur.site, ...((patch.site as object) ?? {}) } }, cur);
    await store().saveSettings(settings);
    return json({ ok: true, settings });
  });
