import { createIntake } from "@/supabase/functions/intake/handler";

import sharp from "sharp";

// Keep only decoded pixels. Drop camera metadata and reject oversized images.
async function cleanPhoto(bytes: Uint8Array) {
  const image = sharp(bytes, {
    limitInputPixels: 1600 * 1600,
    failOn: "warning",
  });
  const meta = await image.metadata();
  if (meta.format !== "jpeg" || meta.width > 1600 || meta.height > 1600) {
    throw Error("Invalid photo");
  }
  return image.autoOrient().jpeg({ quality: 84 }).toBuffer();
}

export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_WORKSHOP_PREVIEW === "true") {
    return new Response(null, { status: 403 });
  }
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
  return createIntake(
    url,
    secret,
    origin,
    cleanPhoto,
  )(request, ip.split(",")[0].trim());
}
