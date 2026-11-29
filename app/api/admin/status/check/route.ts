import { guardAdmin, json, safe } from "@/lib/server/http";
import { allow } from "@/lib/server/limit";
import { cloudinary } from "@/lib/server/cloudinary";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";

type Check = { ok: boolean; note: string };
const timeout = (ms: number) => AbortSignal.timeout(ms);

/** POST /api/admin/status/check — actually talk to each service and report back. */
export const POST = () =>
  safe(async () => {
    const no = await guardAdmin();
    if (no) return no;
    if (!allow("status-check", 20, 10 * 60_000)) return json({ ok: false, error: "Checked a lot just now. Try again in a few minutes." }, 429);

    const database = async (): Promise<Check> => {
      try {
        const t = Date.now();
        const cat = await store().getCatalog();
        return { ok: true, note: `${process.env.MONGODB_URI ? "MongoDB" : "Local file"} OK · ${cat.dishes.length} dishes, ${cat.cuts.length} meat items · ${Date.now() - t} ms` };
      } catch (e) {
        return { ok: false, note: `Can't reach the database: ${(e as Error).message.slice(0, 140)}` };
      }
    };
    const razorpay = async (): Promise<Check> => {
      const id = process.env.RAZORPAY_KEY_ID;
      const secret = process.env.RAZORPAY_KEY_SECRET;
      if (!id || !secret) return { ok: false, note: "Not set up: customers see the test payment screen." };
      try {
        const r = await fetch("https://api.razorpay.com/v1/orders?count=1", { headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}` }, signal: timeout(8000), cache: "no-store" });
        if (r.ok) return { ok: true, note: `Keys work (${id.startsWith("rzp_live_") ? "LIVE: real money" : "TEST mode"}).${process.env.RAZORPAY_WEBHOOK_SECRET ? " Webhook secret set." : " Add RAZORPAY_WEBHOOK_SECRET too."}` };
        return { ok: false, note: r.status === 401 ? "Razorpay rejected the keys. Check the key id and secret." : `Razorpay answered ${r.status}.` };
      } catch {
        return { ok: false, note: "Couldn't reach Razorpay." };
      }
    };
    const uploads = async (): Promise<Check> => {
      const c = cloudinary();
      if (!c) return { ok: false, note: "Not set up: paste photo links instead of uploading." };
      try {
        const r = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/ping`, { headers: { Authorization: `Basic ${Buffer.from(`${c.key}:${c.secret}`).toString("base64")}` }, signal: timeout(8000), cache: "no-store" });
        if (r.ok) return { ok: true, note: `Cloudinary "${c.cloud}" OK · photos go to the "${c.folder}" folder.` };
        return { ok: false, note: r.status === 401 ? "Cloudinary rejected the keys." : `Cloudinary answered ${r.status}.` };
      } catch {
        return { ok: false, note: "Couldn't reach Cloudinary." };
      }
    };
    const [db, rzp, up] = await Promise.all([database(), razorpay(), uploads()]);
    return json({ ok: true, database: db, payments: rzp, uploads: up });
  });
