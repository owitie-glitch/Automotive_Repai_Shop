import type { MetadataRoute } from "next";
export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  const live =
    process.env.NEXT_PUBLIC_WORKSHOP_PREVIEW !== "true" &&
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return { rules: { userAgent: "*", disallow: live ? ["/admin/"] : "/" } };
}
