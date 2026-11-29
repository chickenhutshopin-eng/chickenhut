import { fail, guardAdmin, json, safe } from "@/lib/server/http";
import { allow } from "@/lib/server/limit";
import { cloudinary, uploadTicket } from "@/lib/server/cloudinary";

export const dynamic = "force-dynamic";

/** POST /api/admin/upload — a signed ticket for uploading one photo to Cloudinary. */
export const POST = () =>
  safe(async () => {
    const no = await guardAdmin();
    if (no) return no;
    const c = cloudinary();
    if (!c) return fail("Photo uploads aren't set up yet (Cloudinary keys missing). Paste a photo link for now.", 503);
    if (!allow("upload", 120, 60 * 60_000)) return fail("Too many uploads. Try again in a while.", 429);
    return json({ ok: true, ...uploadTicket(c) });
  });
