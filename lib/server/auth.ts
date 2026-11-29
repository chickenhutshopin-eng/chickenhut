/*
 * Admin sign-in — SERVER ONLY.
 * One shared password (ADMIN_PASSWORD). A successful login sets an httpOnly
 * cookie holding an expiry and an HMAC signature made with SESSION_SECRET,
 * so it can't be forged or edited in the browser.
 */

import "server-only";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";

export const ADMIN_COOKIE = "hut_admin";
const DAYS = 7;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  // Fallback until SESSION_SECRET is set: derive one from the admin password
  // (also server-only), so sessions are still signed.
  const p = process.env.ADMIN_PASSWORD;
  if (p) return createHash("sha256").update(`chickenhut-session:${p}`).digest("hex");
  throw new Error("Set SESSION_SECRET and ADMIN_PASSWORD on the server");
}

const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");
export const sameText = (a: string, b: string) => {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
};

export async function startAdminSession() {
  const exp = Date.now() + DAYS * 86400000;
  const body = Buffer.from(JSON.stringify({ role: "admin", exp })).toString("base64url");
  // https-only on real domains; plain http still works on localhost for testing.
  const host = (await headers()).get("host") ?? "";
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  (await cookies()).set(ADMIN_COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && !local,
    sameSite: "lax",
    path: "/",
    maxAge: DAYS * 86400,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin() {
  const t = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!t) return false;
  const [body, sig] = t.split(".");
  if (!body || !sig) return false;
  try {
    const want = Buffer.from(sign(body));
    const got = Buffer.from(sig);
    if (want.length !== got.length || !timingSafeEqual(want, got)) return false;
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    return p.role === "admin" && p.exp > Date.now();
  } catch {
    return false;
  }
}

/** Requests that change data must come from this site (stops cross-site form posts). */
export async function sameOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (!origin) return h.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === h.get("host");
  } catch {
    return false;
  }
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}
