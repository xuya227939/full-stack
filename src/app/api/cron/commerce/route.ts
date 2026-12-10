import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { api, HttpError } from "@/lib/commerce/http";
import { reconcilePayments } from "@/lib/commerce/reconcile";
import { runCommerceJobs } from "@/lib/commerce/jobs";
export const maxDuration = 300;
export const GET = api(async (request) => {
  const secret = process.env.CRON_SECRET,
    provided = request.headers.get("authorization") || "";
  const expected = `Bearer ${secret}`;
  if (
    !secret ||
    Buffer.byteLength(provided) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
  )
    throw new HttpError(401, "Unauthorized");
  const jobs = await runCommerceJobs();
  const payments = await reconcilePayments();
  return NextResponse.json({ ...jobs, ...payments });
});
