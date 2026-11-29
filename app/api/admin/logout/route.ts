import { json } from "@/lib/server/http";
import { endAdminSession } from "@/lib/server/auth";

export async function POST() {
  await endAdminSession();
  return json({ ok: true });
}
