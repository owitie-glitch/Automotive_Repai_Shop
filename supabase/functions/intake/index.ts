import { createIntake } from "./handler.ts";

const intake = createIntake(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  Deno.env.get("SITE_ORIGIN")!,
);

Deno.serve((req) =>
  intake(
    req,
    req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      "unknown",
  )
);
