import { guardAdmin, json, safe } from "@/lib/server/http";
import { cloudinary } from "@/lib/server/cloudinary";
import { provider } from "@/lib/server/payments";

export const dynamic = "force-dynamic";

/** GET /api/admin/status — which services are set up (never the keys themselves). */
export const GET = () =>
  safe(async () => {
    const no = await guardAdmin(false);
    if (no) return no;
    const key = process.env.RAZORPAY_KEY_ID ?? "";
    return json({
      ok: true,
      payments: provider(),
      razorpayMode: key.startsWith("rzp_live_") ? "live" : key ? "test" : null,
      webhook: !!process.env.RAZORPAY_WEBHOOK_SECRET,
      database: process.env.MONGODB_URI ? "mongodb" : "local-file",
      uploads: !!cloudinary(),
      sessionSecret: (process.env.SESSION_SECRET ?? "").length >= 32,
    });
  });
