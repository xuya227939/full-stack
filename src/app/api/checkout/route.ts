import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createCheckout } from "@/lib/orders";
import { api, assertOrigin, readJson } from "@/lib/commerce/http";
import { checkoutSchema } from "@/lib/commerce/schema";
import { limit } from "@/lib/commerce/limit";
export const POST = api(async (request) => {
  assertOrigin(request);
  const input = checkoutSchema.parse(await readJson(request));
  await limit(request, "checkout", 15);
  const session = await auth();
  if (
    session?.user?.email &&
    session.user.email.toLowerCase() !== input.email.toLowerCase()
  )
    return NextResponse.json(
      { error: "Use your account email when signed in" },
      { status: 400 },
    );
  return NextResponse.json(
    await createCheckout(input, session?.user?.id || null),
  );
});
