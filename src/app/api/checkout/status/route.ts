import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { api } from "@/lib/commerce/http";
export const GET = api(async (request) => {
  const id = new URL(request.url).searchParams.get("session_id");
  if (!id?.startsWith("cs_") || id.length > 300)
    return NextResponse.json({ error: "Invalid session" }, { status: 400 });
  const { data, error } = await createAdminClient()
    .from("orders")
    .select(
      "order_no,payment_status,purchase_mode,total_cents,currency,order_items(sku,product_name,unit_price_cents,quantity)",
    )
    .eq("payment_session_id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data)
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
});
