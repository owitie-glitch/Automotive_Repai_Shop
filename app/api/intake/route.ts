import { createIntake } from "@/supabase/functions/intake/handler";

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const origin = process.env.NEXT_PUBLIC_SITE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (process.env.NEXT_PUBLIC_INTAKE !== "next" || !url || !secret || !origin) {
    return new Response(null, { status: 503 });
  }
  const ip =
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-forwarded-for") ||
    "unknown";
  return createIntake(url, secret, origin)(request, ip.split(",")[0].trim());
}
