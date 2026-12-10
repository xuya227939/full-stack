import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { api, assertOrigin, readJson, HttpError } from "@/lib/commerce/http";
import { limit } from "@/lib/commerce/limit";
import { siteUrl } from "@/lib/commerce/config";
import { z } from "zod";
export const POST = api(async (request) => {
  assertOrigin(request);
  const { email } = z
    .object({ email: z.string().trim().email().max(254) })
    .parse(await readJson(request));
  await limit(request, "password-reset", 5);
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl}/en/reset-password`,
  });
  if (error)
    throw new HttpError(503, "Password reset is temporarily unavailable");
  return NextResponse.json({ ok: true });
});
export const PATCH = api(async (request) => {
  assertOrigin(request);
  const { token_hash, password } = z
    .object({
      token_hash: z.string().min(20).max(512),
      password: z.string().min(10).max(128),
    })
    .parse(await readJson(request));
  await limit(request, "password-reset-confirm", 10);
  const verifier = createAdminClient();
  const { data, error } = await verifier.auth.verifyOtp({
    token_hash,
    type: "recovery",
  });
  if (error || !data.user)
    throw new HttpError(
      400,
      "This reset link is invalid or expired. Request a new one.",
    );
  const { error: updateError } =
    await createAdminClient().auth.admin.updateUserById(data.user.id, {
      password,
    });
  if (updateError) throw new Error("Unable to update password");
  return NextResponse.json({ ok: true });
});
