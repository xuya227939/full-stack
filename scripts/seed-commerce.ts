import { config } from "dotenv";
config({ path: process.env.COMMERCE_ENV_FILE || ".env.local" });
import { createClient } from "@supabase/supabase-js";
import { demoProducts } from "../src/constants/products";
async function main() {
  if (process.env.COMMERCE_ALLOW_DEMO_SEED !== "true")
    throw new Error(
      "Set COMMERCE_ALLOW_DEMO_SEED=true to explicitly load illustrative catalog data into a staging database.",
    );
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const { error } = await db.from("products").insert(demoProducts);
  if (error) throw error;
  console.log(
    `Inserted ${demoProducts.length} sample models. Existing catalog rows are never overwritten.`,
  );
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
