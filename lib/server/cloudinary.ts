/*
 * CLOUDINARY — SERVER ONLY. Photo uploads from the admin go straight from
 * the browser to Cloudinary with a short-lived signature made here, so the
 * API secret never leaves the server and big files never touch Vercel.
 *
 * Set either CLOUDINARY_URL (cloudinary://KEY:SECRET@CLOUD_NAME) or
 * CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET.
 */

import "server-only";
import { createHash } from "crypto";

export type CloudinaryConfig = { cloud: string; key: string; secret: string; folder: string };

export function cloudinary(): CloudinaryConfig | null {
  const folder = (process.env.CLOUDINARY_FOLDER || "chicken-hut").replace(/[^\w/-]/g, "");
  const url = process.env.CLOUDINARY_URL;
  if (url) {
    const m = /^cloudinary:\/\/([^:]+):([^@]+)@([\w-]+)/.exec(url.trim());
    if (m) return { key: m[1], secret: m[2], cloud: m[3], folder };
  }
  const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const key = process.env.CLOUDINARY_API_KEY?.trim();
  const secret = process.env.CLOUDINARY_API_SECRET?.trim();
  return cloud && key && secret ? { cloud, key, secret, folder } : null;
}

/** Cloudinary's signature: sorted "k=v&k=v" + secret, SHA-1 hex. */
export function sign(params: Record<string, string | number>, secret: string) {
  const s = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(s + secret).digest("hex");
}

/** Signed fields for one upload (valid for about an hour). */
export function uploadTicket(c: CloudinaryConfig) {
  const params = { allowed_formats: "jpg,jpeg,png,webp,avif,heic", folder: c.folder, timestamp: Math.floor(Date.now() / 1000) };
  return { url: `https://api.cloudinary.com/v1_1/${c.cloud}/image/upload`, cloud: c.cloud, fields: { ...params, api_key: c.key, signature: sign(params, c.secret) } };
}
