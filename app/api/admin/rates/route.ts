import { body, fail, guardAdmin, json, safe } from "@/lib/server/http";
import { store } from "@/lib/server/store";

/**
 * PUT /api/admin/rates { rates: { [cutId]: rupeesPerKg }, available?: { [cutId]: boolean } }
 * The morning rate update: every changed rate keeps yesterday's for the ▲/▼.
 */
export const PUT = (req: Request) =>
  safe(async () => {
    const no = await guardAdmin();
    if (no) return no;
    const b = await body(req);
    const rates = (b?.rates ?? {}) as Record<string, unknown>;
    const avail = (b?.available ?? {}) as Record<string, unknown>;
    const cat = await store().getCatalog();
    let changed = 0;
    for (const c of cat.cuts) {
      const r = rates[c.id];
      const a = avail[c.id];
      const rate = typeof r === "number" && Number.isFinite(r) && r > 0 && r <= 100000 ? Math.round(r) : c.rate;
      const available = typeof a === "boolean" ? a : c.available;
      if (rate === c.rate && available === c.available) continue;
      await store().saveCut({ ...c, prevRate: rate !== c.rate ? c.rate : c.prevRate, rate, available });
      changed++;
    }
    if (!changed) return fail("Nothing changed.");
    await store().saveSettings({ ...cat.settings, ratesUpdatedAt: Date.now() });
    return json({ ok: true, changed });
  });
