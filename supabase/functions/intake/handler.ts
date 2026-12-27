import { createClient } from "@supabase/supabase-js";

function available(date: string, time: string, info: Record<string, string>) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: info.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts()
      .map((p) => [p.type, p.value]),
  );
  const now =
    [parts.year, parts.month, parts.day].join("-") +
    " " +
    parts.hour +
    ":" +
    parts.minute;
  const dt = new Date(date + "T12:00:00Z");
  return (
    Number.isFinite(+dt) &&
    dt.toISOString().slice(0, 10) === date &&
    date + " " + time > now &&
    info.days.split(",").map(Number).includes(dt.getUTCDay()) &&
    info.slots
      .split(",")
      .map((t) => t.trim())
      .includes(time)
  );
}
export function createIntake(
  url: string,
  secret: string,
  origin: string,
  cleanPhoto?: (bytes: Uint8Array) => Promise<Uint8Array>,
) {
  const db = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const headers = {
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  const reply = (status: number, id?: string) =>
    Response.json(id ? { id } : { error: "Request rejected" }, {
      status,
      headers,
    });
  return async (req: Request, ip: string) => {
    if (!origin || req.headers.get("origin") !== origin) return reply(403);
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (req.method !== "POST") return reply(405);
    if (
      req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json"
    )
      return reply(415);
    const size = Number(req.headers.get("content-length"));
    if (
      !Number.isSafeInteger(size) ||
      size <= 0 ||
      size > (cleanPhoto ? 4200000 : 6100000)
    )
      return reply(413);
    const storage = db.storage.from("requests");
    const paths: string[] = [];
    let saved = false;
    try {
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(ip + new Date().toISOString().slice(0, 10)),
      );
      const { data: allow, error: limitError } = await db.rpc("allow_intake", {
        client: Array.from(new Uint8Array(hash)).join("."),
      });
      if (limitError) return reply(503);
      if (!allow) return reply(429);
      const { kind, details: d, photos } = await req.json();
      if (
        !["quote", "booking", "contact"].includes(kind) ||
        !d ||
        !Array.isArray(photos) ||
        photos.length > (kind === "contact" ? 0 : 3)
      ) {
        return reply(400);
      }
      const keys = [
        "name",
        "phone",
        "email",
        "message",
        "service",
        "make",
        "model",
        "registration",
        "mileage",
        "year",
        "date",
        "time",
      ];
      const count = kind === "contact" ? 4 : kind === "quote" ? 10 : 12;
      const details: Record<string, string> = {};
      for (const [i, k] of keys.entries()) {
        const val = d[k];
        if (
          typeof val !== "string" ||
          (k !== "message" && /[\u0000-\u001f\u007f]/.test(val)) ||
          val.length > (k === "message" ? 2500 : 120) ||
          (i < count ? !val.trim() : val !== "")
        ) {
          return reply(400);
        }
        details[k] = val.trim();
      }
      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email) ||
        !/^[-+() .0-9]{7,24}$/.test(d.phone) ||
        d.phone.replace(/\D/g, "").length < 7
      ) {
        return reply(400);
      }
      if (kind === "booking" && d.colour !== undefined) {
        if (
          typeof d.colour !== "string" ||
          (d.colour !== "" &&
            !/^(White|Silver|Grey|Black|Red|Blue|Green|Yellow|#[a-fA-F0-9]{6})$/.test(
              d.colour,
            ))
        ) {
          return reply(400);
        }
        details.colour = d.colour;
      }
      if (kind !== "contact") {
        if (
          !/^\d{4}$/.test(d.year) ||
          +d.year < 1886 ||
          +d.year > new Date().getUTCFullYear() ||
          !/^\d{1,7}$/.test(d.mileage)
        ) {
          return reply(400);
        }
        const { data } = await db
          .from("workshop")
          .select("content")
          .eq("id", 1)
          .single();
        if (!data) return reply(503);
        if (
          d.service !== "Other / Not sure" &&
          !data.content.services.some(
            (s: { name: string; enabled: boolean }) =>
              s.name === d.service && s.enabled,
          )
        ) {
          return reply(400);
        }
        if (
          kind === "booking" &&
          !available(d.date, d.time, data.content.info)
        ) {
          return reply(409);
        }
      }
      for (const photo of photos) {
        if (
          typeof photo !== "string" ||
          !photo.startsWith("data:image/jpeg;base64,") ||
          photo.length > 2000023
        ) {
          return reply(400);
        }
        const bytes = Uint8Array.from(atob(photo.slice(23)), (ch) =>
          ch.charCodeAt(0),
        );
        if (
          bytes.length < 100 ||
          bytes[0] !== 255 ||
          bytes[1] !== 216 ||
          bytes[2] !== 255 ||
          bytes.at(-2) !== 255 ||
          bytes.at(-1) !== 217
        ) {
          return reply(400);
        }
        const image = cleanPhoto ? await cleanPhoto(bytes) : bytes;
        if (image.byteLength > 1500000) return reply(413);
        const path = crypto.randomUUID() + ".jpg";
        const { error } = await storage.upload(path, image, {
          contentType: "image/jpeg",
          upsert: false,
        });
        if (error) return reply(503);
        paths.push(path);
      }
      const { data, error } = await db
        .from("requests")
        .insert({ kind, details, photos: paths })
        .select("id")
        .single();
      if (error) return reply(error.code === "23505" ? 409 : 503);
      saved = true;
      return reply(201, data.id);
    } catch {
      return reply(400);
    } finally {
      if (!saved && paths.length) await storage.remove(paths);
    }
  };
}
