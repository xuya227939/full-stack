import { checkRateLimit, getClientIP } from "@/lib/rateLimit";
import { createAdminClient } from "@/lib/supabase/admin";
import { HttpError } from "./http";
import { createHash } from "node:crypto";
export async function limit(request: Request, kind: string, max = 10) {
  const ip = createHash("sha256")
    .update(getClientIP(request))
    .digest("hex")
    .slice(0, 32);
  // Reuse Redis when configured; DB fallback enforces limits across server instances.
  if (process.env.REDIS_URL) {
    const result = await checkRateLimit(ip, {
      windowSeconds: 3600,
      maxRequests: max,
      keyPrefix: `commerce:${kind}`,
    });
    if (!result.allowed)
      throw new HttpError(429, "Too many requests. Please try again later.");
  }
  const { data, error } = await createAdminClient().rpc("commerce_limit", {
    p_key: `${kind}:${ip}`,
    p_limit: max,
  });
  if (error) throw new Error("Rate limiter unavailable");
  if (!data)
    throw new HttpError(429, "Too many requests. Please try again later.");
}
