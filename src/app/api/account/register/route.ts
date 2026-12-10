import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { api, assertOrigin, readJson } from "@/lib/commerce/http";
import { limit } from "@/lib/commerce/limit";
import { siteUrl } from "@/lib/commerce/config";
export const POST = api(async (request) => {
  assertOrigin(request);
  const input = z
    .object({
      email: z.string().email().max(254),
      password: z.string().min(10).max(128),
      name: z.string().trim().min(1).max(120),
    })
    .parse(await readJson(request));
  await limit(request, "register", 5);
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await db.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: `${siteUrl}/en/signin`,
      data: { username: input.name },
    },
  });
  if (error) throw error;
  return NextResponse.json({ ok: true });
});
