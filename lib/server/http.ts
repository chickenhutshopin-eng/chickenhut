import "server-only";
import { NextResponse } from "next/server";
import { isAdmin, sameOrigin } from "@/lib/server/auth";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (error: string, status = 400, extra: Record<string, unknown> = {}) => json({ ok: false, error, ...extra }, status);

/** Parse a JSON body (max ~64 KB). */
export async function body(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (text.length > 64_000) return null;
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

/** For admin routes: null if allowed, otherwise the error response. */
export async function guardAdmin(write = true) {
  if (write && !(await sameOrigin())) return fail("Bad origin.", 403);
  if (!(await isAdmin())) return fail("Please sign in again.", 401);
  return null;
}

/** Run a handler and turn unexpected errors into a clean 500. */
export async function safe(fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (e) {
    console.error("[api]", e);
    return fail("Something went wrong on our side. Please try again.", 500);
  }
}
