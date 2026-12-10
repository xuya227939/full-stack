import { auth } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { HttpError } from "./http";
export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new HttpError(401, "Please sign in");
  return session.user;
}
export async function requireAdmin() {
  const user = await requireUser();
  const { data, error } = await createAdminClient()
    .from("commerce_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || data?.role !== "admin")
    throw new HttpError(403, "Administrator access required");
  return user;
}
