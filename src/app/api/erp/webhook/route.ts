import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { api, HttpError } from "@/lib/commerce/http";
import { erpEventSchema } from "@/lib/commerce/schema";
import { verifyErp } from "@/lib/commerce/erp";
export const POST = api(async (request) => {
  const secret = process.env.ERP_WEBHOOK_SECRET;
  if (!secret) throw new HttpError(503, "ERP is not configured");
  const body = await request.text();
  if (body.length > 100000) throw new HttpError(413, "Request too large");
  if (
    !verifyErp(
      body,
      request.headers.get("x-erp-timestamp"),
      request.headers.get("x-erp-signature"),
      secret,
    )
  )
    throw new HttpError(401, "Invalid or expired ERP signature");
  let json;
  try {
    json = JSON.parse(body);
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
  const event = erpEventSchema.parse(json);
  if (Date.parse(event.occurred_at) > Date.now() + 300000)
    throw new HttpError(400, "Future event time");
  const { data, error } = await createAdminClient().rpc("commerce_erp_event", {
    p_event: event,
  });
  if (error) throw new Error(error.message);
  return NextResponse.json({ received: true, applied: data });
});
