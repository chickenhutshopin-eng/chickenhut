import { json, safe } from "@/lib/server/http";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** GET /api/catalog — menu, meat rates and public settings. */
export const GET = () =>
  safe(async () => {
    const { dishes, cuts, settings } = await store().getCatalog();
    return json({ dishes, cuts, settings });
  });
