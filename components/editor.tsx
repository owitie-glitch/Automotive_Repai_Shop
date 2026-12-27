"use client";
import { useEffect, useState } from "react";
import { useSite } from "./shell";
import { saveSettings, publishImage } from "@/lib/store";
import { fields, message, Settings, clock } from "@/lib/model";
type Field = keyof typeof fields;
const labels: Record<Field, string> = {
  name: "Workshop name",
  address: "Street address including city and country",
  phone: "Phone",
  email: "Email",
  whatsapp: "WhatsApp with country code",
  hours: "Business hours",
  google: "Google Business profile URL",
  instagram: "Instagram URL",
  facebook: "Facebook URL",
  timezone: "Time zone (IANA)",
  slots: "Appointment times, separated by commas",
  days: "Open days (0 Sunday, 1 Monday, …, 6 Saturday)",
};
export default function Editor({ tab }: { tab: number }) {
  const { config, change } = useSite();
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [saved, say] = useState(false);
  useEffect(() => {
    if (saved) {
      const id = setTimeout(() => say(false), 3500);
      return () => clearTimeout(id);
    }
  }, [saved]);
  async function save(build: () => Promise<Settings>) {
    wait(true);
    fail("");
    say(false);
    try {
      const updated = await build();
      await saveSettings(updated);
      change(updated);
      say(true);
      return true;
    } catch (e) {
      fail(message(e));
      return false;
    } finally {
      wait(false);
    }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      fd = new FormData(form),
      value = (k: string) => String(fd.get(k) || "").trim(),
      pic = (k: string) => publishImage(fd.get(k) as File);
    const ok = await save(async () => {
      if (tab === 5)
        return {
          ...config,
          services: config.services.map((s) => ({
            ...s,
            enabled: fd.has(s.slug),
            description: value(s.slug + "summary"),
            detail: value(s.slug + "detail"),
          })),
        };
      if (tab === 7) {
        const info = { ...config.info };
        for (const k of Object.keys(fields) as Field[]) info[k] = value(k);
        if (
          !info.name ||
          !info.days.match(/^[0-6](,\s*[0-6])*$/) ||
          !info.slots.match(
            /^([01]\d|2[0-3]):[0-5]\d(,\s*([01]\d|2[0-3]):[0-5]\d)*$/,
          )
        )
          throw Error(
            "Enter a name, days like 1,2,3 and times like 08:00, 13:30.",
          );
        for (const link of [info.google, info.instagram, info.facebook]) {
          if (
            link &&
            (!URL.canParse(link) || new URL(link).protocol !== "https:")
          )
            throw Error("Use secure HTTPS links for all public profiles.");
        }
        info.slots = [
          ...new Set(info.slots.split(",").map((s) => s.trim())),
        ].join(", ");
        clock(info);
        return {
          ...config,
          info,
          indicators: [0, 1, 2].map((i) => value("proof" + i)).filter(Boolean),
        };
      }
      if (tab === 8)
        return {
          ...config,
          reviews: [
            ...config.reviews,
            { author: value("author"), quote: value("quote") },
          ],
        };
      if (fd.has("photo"))
        return {
          ...config,
          gallery: [
            ...config.gallery,
            { caption: value("caption"), url: await pic("photo") },
          ],
        };
      return {
        ...config,
        projects: [
          ...config.projects,
          {
            title: value("title"),
            description: value("description"),
            category: value("category"),
            before: await pic("before"),
            after: await pic("after"),
            demo: false,
          },
        ],
      };
    });
    if (ok && (tab === 6 || tab === 8)) form.reset();
  }
  const file = (key: string) => (
    <label>
      {key[0].toUpperCase() + key.slice(1)} image
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        required
        name={key}
      />
    </label>
  );
  const button = (label: string) => (
    <button disabled={busy} className="btn">
      {busy ? "Saving…" : label}
    </button>
  );
  const remove = (key: "gallery" | "projects" | "reviews", index: number) => (
    <button
      disabled={busy}
      className="textlink"
      onClick={() => {
        if (confirm("Remove this item from the site?"))
          save(async () => ({
            ...config,
            [key]: config[key].filter((_, i) => i !== index),
          }));
      }}
    >
      Remove
    </button>
  );
  return (
    <div className="stack" onChange={() => say(false)}>
      {tab === 5 && (
        <form onSubmit={submit}>
          <p>Publish only services the workshop has confirmed.</p>
          <div className="adminlist">
            {config.services.map((s) => (
              <div key={s.slug} className="panel stack">
                <label>
                  <input
                    name={s.slug}
                    type="checkbox"
                    defaultChecked={s.enabled}
                  />
                  {s.name}
                </label>
                <label>
                  Summary
                  <input
                    name={s.slug + "summary"}
                    defaultValue={s.description}
                    required
                  />
                </label>
                <label>
                  Service details
                  <textarea
                    defaultValue={s.detail}
                    name={s.slug + "detail"}
                    required
                  />
                </label>
              </div>
            ))}
          </div>
          {button("Save services")}
        </form>
      )}
      {tab === 7 && (
        <form className="panel" onSubmit={submit}>
          <h3>Business settings</h3>
          <p>
            Leave unverified contact fields empty. Add a full address for Google
            Maps and directions.
          </p>
          <div className="formgrid">
            {(Object.keys(fields) as Field[]).map((k) => {
              const url = labels[k].endsWith("URL");
              return (
                <label key={k}>
                  {labels[k]}
                  <input
                    name={k}
                    defaultValue={config.info[k]}
                    type={url ? "url" : k === "email" ? "email" : "text"}
                    required={["name", "timezone", "days", "slots"].includes(k)}
                    pattern={
                      url
                        ? "https://.+"
                        : k === "whatsapp"
                          ? "[+]?[0-9]{7,15}"
                          : undefined
                    }
                  />
                </label>
              );
            })}
          </div>
          <h3>Verified business highlights</h3>
          <p>Leave blank to show online features.</p>
          {[0, 1, 2].map((i) => (
            <label key={i}>
              Highlight {i + 1}
              <input
                name={"proof" + i}
                maxLength={24}
                defaultValue={config.indicators[i]}
              />
            </label>
          ))}
          {button("Save settings")}
        </form>
      )}
      {tab === 8 && (
        <>
          <form className="panel" onSubmit={submit}>
            <h3>Publish a customer review</h3>
            <label>
              Customer display name
              <input name="author" required />
            </label>
            <label>
              Original review
              <textarea name="quote" required />
            </label>
            <label>
              <input type="checkbox" required />I have verified the review and
              have permission to publish it.
            </label>
            {button("Add review")}
          </form>
          {config.reviews.map(({ author, quote }, i) => (
            <div key={i} className="panel">
              {author}
              <p>{quote}</p>
              {remove("reviews", i)}
            </div>
          ))}
        </>
      )}
      {tab === 6 && (
        <>
          <p>
            Use approved project photographs. JPEG, PNG or WebP up to 5 MB each.
          </p>
          <div className="adminlist">
            <form className="panel" onSubmit={submit}>
              <h3>New project</h3>
              <label>
                Project title
                <input name="title" required />
              </label>
              <label>
                Category
                <input name="category" required />
              </label>
              <label>
                Description
                <textarea name="description" required />
              </label>
              {file("before")}
              {file("after")}
              {button("Add project")}
            </form>
            <form className="panel" onSubmit={submit}>
              <h3>Workshop gallery</h3>
              <label>
                Caption
                <input name="caption" required />
              </label>
              {file("photo")}
              {button("Add image")}
            </form>
          </div>
          <div className="servicegrid">
            {config.projects.map((p, i) => (
              <div key={"project" + i}>
                <img loading="lazy" src={p.after} alt={p.title} />
                {p.title}
                {remove("projects", i)}
              </div>
            ))}
            {config.gallery.map((p, i) => (
              <div key={i}>
                <img loading="lazy" src={p.url} alt={p.caption} />
                {p.caption}
                {remove("gallery", i)}
              </div>
            ))}
          </div>
        </>
      )}
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      {saved && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white text-black px-5 py-3 shadow-xl"
        >
          Changes saved
        </div>
      )}
    </div>
  );
}
