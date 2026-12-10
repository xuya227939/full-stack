export const brand = "VERDANT";
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/$/, "");
export function siteOrigin() {
  return new URL(siteUrl).origin;
}
export const contactEmail = process.env.NEXT_PUBLIC_SALES_EMAIL || "";
export const whatsapp =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "") || "";
export const jsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c");
