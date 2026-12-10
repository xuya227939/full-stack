import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { api, assertOrigin, readJson } from "@/lib/commerce/http";
import { quoteSchema } from "@/lib/commerce/schema";
import { limit } from "@/lib/commerce/limit";
export const POST = api(async (request) => {
  assertOrigin(request);
  const { website, ...input } = quoteSchema.parse(await readJson(request));
  void website;
  await limit(request, "quote", 5);
  const session = await auth();
  const db = createAdminClient();
  if (input.product_id) {
    const { data, error } = await db
      .from("products")
      .select("model_code")
      .eq("id", input.product_id)
      .eq("status", "published")
      .single();
    if (error)
      return NextResponse.json(
        { error: "Selected model is unavailable" },
        { status: 400 },
      );
    input.product_model = data.model_code;
  }
  const { data, error } = await db
    .from("quotes")
    .insert({ ...input, user_id: session?.user?.id || null })
    .select("id,quote_no")
    .single();
  if (error) throw new Error("Quote could not be saved");
  return NextResponse.json({ quote_no: data.quote_no }, { status: 201 });
});
