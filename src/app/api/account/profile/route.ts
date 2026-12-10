import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/commerce/auth";
import { api, assertOrigin, readJson } from "@/lib/commerce/http";
import { z } from "zod";
export const PATCH = api(async (request) => {
  assertOrigin(request);
  const user = await requireUser(),
    { name } = z
      .object({ name: z.string().trim().min(1).max(120) })
      .parse(await readJson(request));
  const { error } = await createAdminClient().auth.admin.updateUserById(
    user.id,
    { user_metadata: { username: name } },
  );
  if (error) throw error;
  return NextResponse.json({ ok: true });
});
