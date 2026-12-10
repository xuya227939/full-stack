import { redirect } from "next/navigation";
export default async function Shop({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang } = await params,
    query = await searchParams,
    p = new URLSearchParams();
  for (const [k, v] of Object.entries(query))
    if (typeof v === "string") p.set(k, v);
  redirect(`/${lang}/golf-carts${p.size ? `?${p}` : ""}`);
}
