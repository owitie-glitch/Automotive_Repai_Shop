import { get, set, update } from "idb-keyval";
import { createClient } from "@supabase/supabase-js";
import { initial, Entry, Settings, times } from "./model";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const preview = process.env.NEXT_PUBLIC_WORKSHOP_PREVIEW === "true";
const nextIntake = process.env.NEXT_PUBLIC_INTAKE === "next";
export const demo =
  !preview &&
  !nextIntake &&
  !url &&
  !key &&
  process.env.NEXT_PUBLIC_LIVE !== "true";
export const db =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: false, detectSessionInUrl: false },
      })
    : null;
export const defaults: Settings = demo
  ? initial
  : {
      ...initial,
      projects: [],
      gallery: [],
      services: initial.services.map((s) => ({ ...s, enabled: false })),
    };
// Keep saved edits and visibility choices when the catalogue grows.
function withNewServices(saved?: Settings): Settings {
  if (!saved) return defaults;
  const known = new Set(saved.services.map((s) => s.slug));
  const additions = defaults.services.filter((s) => !known.has(s.slug));
  return additions.length
    ? { ...saved, services: [...saved.services, ...additions] }
    : saved;
}
export async function settings(signal?: AbortSignal): Promise<Settings> {
  if (demo) return withNewServices(await get("settings"));
  if (!db) throw Error("Workshop connection is incomplete.");
  const query = db.from("workshop").select("content").eq("id", 1);
  if (signal) query.abortSignal(signal);
  const { data, error } = await query.maybeSingle();
  if (error) throw Error("Workshop information unavailable. Please reload.");
  return withNewServices(data?.content);
}
export async function saveSettings(content: Settings) {
  if (demo) return set("settings", content);
  const { error } = await db!.from("workshop").upsert({ id: 1, content });
  if (error) throw Error(error.message);
}
export async function entries(): Promise<Entry[]> {
  if (demo) return (await get("requests")) || [];
  const result: Entry[] = [];
  for (let i = 0; ; i += 500) {
    const { data, error } = await db!
      .from("requests")
      .select("*")
      .order("created_at", { ascending: false })
      .range(i, i + 499);
    if (error) throw Error(error.message);
    result.push(...data);
    if (data.length < 500) return result;
  }
}
export async function occupied(day: string): Promise<string[]> {
  if (preview) return [];
  if (demo)
    return (await entries())
      .filter(
        (e) =>
          e.kind === "booking" &&
          e.details.date === day &&
          e.status !== "Cancelled",
      )
      .map((e) => e.details.time);
  const { data, error } = await db!.rpc("occupied", { day });
  if (error) throw Error("Could not check availability.");
  return data || [];
}
export function read(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(Error("Could not read photo."));
    r.readAsDataURL(file);
  });
}
export async function compress(file: File, attachment = false) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw Error("Choose JPEG, PNG or WebP images up to 5 MB each.");
  const img = await createImageBitmap(file);
  const ratio = Math.min(1600 / Math.max(img.width, img.height), 1);
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * ratio);
  c.height = Math.round(img.height * ratio);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  // Leave space for three base64 attachments and the form in a Vercel request.
  const limit = attachment && nextIntake ? 1000000 : 1500000;
  for (const quality of [0.84, 0.72, 0.6]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      c.toBlob(resolve, "image/jpeg", quality),
    );
    if (blob && blob.size <= limit) return blob;
  }
  throw Error("Please choose a smaller photo.");
}
export async function publishImage(file: File) {
  const blob = await compress(file);
  if (demo) return read(blob);
  const store = db!.storage.from("gallery"),
    path = crypto.randomUUID() + ".jpg";
  const { error } = await store.upload(path, blob);
  if (error) throw Error(error.message);
  return store.getPublicUrl(path).data.publicUrl;
}
export async function photoURL(path: string) {
  if (demo) return path;
  const { error, data } = await db!.storage
    .from("requests")
    .createSignedUrl(path, 300);
  if (error) throw Error(error.message);
  return data.signedUrl;
}
const conflict = "This time is unavailable. Choose another slot.";
export async function persist(e: Entry, edit = false) {
  if (preview) {
    if (edit) throw Error("Preview is read-only.");
    return "preview";
  }
  if (demo) {
    const config = await settings();
    await update("requests", (list: Entry[] = []) => {
      if (e.kind === "booking" && e.status !== "Cancelled") {
        const { date, time } = e.details;
        if (
          (!edit || e.status === "Rescheduled") &&
          !times(date, config.info).includes(time)
        )
          throw Error(conflict);
        if (
          list.some(
            (x) =>
              x.id !== e.id &&
              x.kind === "booking" &&
              x.status !== "Cancelled" &&
              x.details.date === date &&
              x.details.time === time,
          )
        )
          throw Error(conflict);
      }
      return [e, ...list.filter((x) => x.id !== e.id)];
    });
    return e.id;
  }
  if (edit) {
    const { error } = await db!
      .from("requests")
      .update({ details: e.details, status: e.status })
      .eq("id", e.id)
      .select()
      .single();
    if (error) throw Error(error.code === "23505" ? conflict : error.message);
    return e.id;
  }
  const body = { kind: e.kind, details: e.details, photos: e.photos };
  if (nextIntake) {
    const response = await fetch("/api/intake/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.status === 409) throw Error(conflict);
    if (response.status === 413) throw Error("Please choose smaller photos.");
    if (response.status === 429)
      throw Error("Too many requests. Please try again later.");
    const result = response.ok && (await response.json());
    if (!result?.id)
      throw Error("Submission failed. Check your information and try again.");
    return String(result.id);
  }
  const { data, error } = await db!.functions.invoke("intake", { body });
  if (error || !data?.id)
    throw Error(
      error?.context?.status === 409
        ? conflict
        : "Submission failed. Check your information and try again.",
    );
  return String(data.id);
}
