import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/commerce/auth";
import { api, assertOrigin, readJson, HttpError } from "@/lib/commerce/http";
import { addressSchema } from "@/lib/commerce/schema";
import { z } from "zod";
export const POST = api(async (request) => {
  assertOrigin(request);
  const user = await requireUser(),
    address = addressSchema.parse(await readJson(request));
  const { data, error } = await createAdminClient().rpc(
    "commerce_save_address",
    { p_user: user.id, p_address: address },
  );
  if (error) throw error;
  return NextResponse.json({ id: data }, { status: 201 });
});
export const DELETE = api(async (request) => {
  assertOrigin(request);
  const user = await requireUser(),
    { id } = z.object({ id: z.string().uuid() }).parse(await readJson(request));
  const { error } = await createAdminClient()
    .from("customer_addresses")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new HttpError(503, "Unable to remove address");
  return NextResponse.json({ ok: true });
});
