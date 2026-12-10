import { NextResponse } from "next/server";
import { createCheckout } from "@/lib/orders";
import { api, assertOrigin, readJson } from "@/lib/commerce/http";
import { requireAdmin } from "@/lib/commerce/auth";
import { paymentLinkSchema } from "@/lib/commerce/schema";
export const POST = api(async (request) => {
  assertOrigin(request);
  await requireAdmin();
  return NextResponse.json(
    await createCheckout(
      paymentLinkSchema.parse(await readJson(request)),
      null,
      true,
    ),
  );
});
