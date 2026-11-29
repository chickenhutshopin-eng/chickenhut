import { body, fail, json, safe } from "@/lib/server/http";
import { clientIp, sameOrigin, sameText, startAdminSession } from "@/lib/server/auth";
import { allow } from "@/lib/server/limit";

/** POST /api/admin/login { password } */
export const POST = (req: Request) =>
  safe(async () => {
    if (!(await sameOrigin())) return fail("Bad origin.", 403);
    const pass = process.env.ADMIN_PASSWORD;
    if (!pass) return fail("Admin login isn't set up yet: add ADMIN_PASSWORD on the server.", 503);
    if (!allow(`login:${await clientIp()}`, 8, 15 * 60_000)) return fail("Too many attempts. Try again in 15 minutes.", 429);
    const b = await body(req);
    if (typeof b?.password !== "string" || !sameText(b.password, pass)) return fail("Wrong password.", 401);
    await startAdminSession();
    return json({ ok: true });
  });
