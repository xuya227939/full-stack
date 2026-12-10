import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/commerce/auth";
import { api, assertOrigin, readJson, HttpError } from "@/lib/commerce/http";
import { productSchema, quoteStatuses } from "@/lib/commerce/schema";
import { z } from "zod";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ resource: string }> },
) {
  const { resource } = await params;
  return api(async (req) => {
    assertOrigin(req);
    await requireAdmin();
    const input = await readJson(req),
      db = createAdminClient();
    if (resource === "products") {
      const { id, ...product } = productSchema.parse(input);
      const { data, error } = id
        ? await db
            .from("products")
            .update(product)
            .eq("id", id)
            .select("id")
            .single()
        : await db.from("products").insert(product).select("id").single();
      if (error)
        throw new HttpError(
          error.code === "23505" ? 409 : 503,
          error.code === "23505"
            ? "SKU or slug already exists"
            : "Unable to save product",
        );
      revalidatePath("/en");
      revalidatePath("/en/golf-carts");
      revalidatePath("/[lang]/product/[slug]", "page");
      return NextResponse.json(data);
    }
    if (resource === "quotes") {
      const { id, ...update } = z
        .object({
          id: z.string().uuid(),
          status: z.enum(quoteStatuses),
          internal_notes: z.string().max(10000),
        })
        .parse(input);
      const { error } = await db.from("quotes").update(update).eq("id", id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }
    if (resource === "retry") {
      const { id } = z.object({ id: z.string().uuid() }).parse(input);
      const { data: job, error: lookup } = await db
        .from("commerce_jobs")
        .select("status")
        .eq("id", id)
        .single();
      if (lookup) throw new HttpError(404, "Job not found");
      if (job.status === "processing")
        throw new HttpError(409, "Job is currently running");
      const { error } = await db
        .from("commerce_jobs")
        .update({
          status: "pending",
          attempts: 0,
          next_retry_at: new Date().toISOString(),
          last_error: null,
          alerted_at: null,
        })
        .eq("id", id)
        .neq("status", "processing");
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }
    throw new HttpError(404, "Unknown operation");
  })(request);
}
