"use client";
import { useState, useEffect, useRef } from "react";
import { useSite, Tag } from "./shell";
import RecoveryContact from "./recovery-contact";
import { recoverySlug, blank, clock, times, message, Kind } from "@/lib/model";
import { compress, read, persist, demo, preview, occupied } from "@/lib/store";
import { CircleCheck, Upload, X } from "lucide-react";
import VehiclePreview from "./vehicle-preview";
import VehicleFields from "./vehicle-fields";
const names: Record<keyof typeof blank, string> = {
  make: "Vehicle make",
  model: "Vehicle model",
  colour: "Vehicle colour",
  registration: "Registration number",
  year: "Manufacturing year",
  mileage: "Mileage (km)",
  service: "Service",
  name: "Full name",
  email: "Email address",
  phone: "Phone number",
  date: "Preferred date",
  time: "Available time",
  message: "Problem description",
};
const steps = [
  "Vehicle information",
  "Service requirements",
  "Appointment",
  "Confirmation",
];
type Key = keyof typeof blank;
export default function Intake({ kind }: { kind: Kind }) {
  const {
    config: { services, info },
    ready,
  } = useSite();
  const [d, set] = useState(blank),
    [step, next] = useState(0),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [photos, attach] = useState<string[]>([]),
    [ref, done] = useState("");
  const [slots, show] = useState<string[] | null>([]),
    [version, refresh] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const booking = kind === "booking",
    contact = kind === "contact",
    quote = kind === "quote";
  useEffect(() => {
    const service = services.find(
      (s) =>
        s.enabled &&
        s.slug === new URLSearchParams(location.search).get("service"),
    );
    if (service && !contact && ready)
      set((old) => ({ ...old, service: service.name }));
  }, [services, contact, ready]);
  useEffect(() => {
    if (!d.date) return;
    let active = true;
    show(null);
    occupied(d.date)
      .then((taken) => {
        if (active) show(times(d.date, info).filter((t) => !taken.includes(t)));
      })
      .catch((e) => {
        if (active) {
          show([]);
          fail(message(e));
        }
      });
    return () => {
      active = false;
    };
  }, [d.date, info, version]);
  function change(k: Key, v: string) {
    set((prev) => ({ ...prev, [k]: v, ...(k === "date" ? { time: "" } : {}) }));
    fail("");
  }
  function field(k: Key) {
    const number = k === "year" || k === "mileage";
    return (
      <label key={k}>
        {names[k]}
        <input
          required
          name={k}
          value={d[k]}
          onChange={(e) => change(k, e.target.value)}
          type={
            number
              ? "number"
              : k === "email"
                ? "email"
                : k === "phone"
                  ? "tel"
                  : k === "date"
                    ? "date"
                    : "text"
          }
          pattern={
            k === "phone"
              ? "(?=(?:.*[0-9]){7})[0-9+\\(\\) .\\-]{7,24}"
              : k === "email"
                ? "[^\\s@]+@[^\\s@]+\\.[^\\s@]+"
                : number || k === "date"
                  ? undefined
                  : ".*\\S.*"
          }
          title={
            k === "phone"
              ? "Enter a phone number with at least 7 digits"
              : undefined
          }
          min={
            k === "year"
              ? 1886
              : k === "mileage"
                ? 0
                : k === "date"
                  ? clock(info).date
                  : undefined
          }
          max={
            k === "year"
              ? new Date().getFullYear()
              : k === "mileage"
                ? 9999999
                : undefined
          }
          maxLength={120}
        />
      </label>
    );
  }
  function jump(n: number) {
    next(n);
    fail("");
    root.current?.scrollIntoView({ block: "start" });
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if ((quote || step === 1 || contact) && !d.message.trim()) {
      fail("Enter a description before continuing.");
      return;
    }
    if (booking && step < 2) {
      jump(step + 1);
      return;
    }
    wait(true);
    fail("");
    try {
      const details = Object.fromEntries(
        Object.entries(d).map(([k, v]) => [k, v.trim()]),
      ) as typeof d;
      if (booking && !times(details.date, info).includes(details.time))
        throw Error("Choose an available time.");
      if (!details.message) throw Error("Please include a description.");
      const id = await persist({
        kind,
        details,
        photos,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        status: "Pending",
      });
      done(id);
      jump(3);
    } catch (e) {
      fail(message(e));
      if (booking) {
        set({ ...d, time: "" });
        refresh((v) => v + 1);
      }
    } finally {
      wait(false);
    }
  }
  const recovery = services.some(
    (s) => s.enabled && s.slug === recoverySlug && s.name === d.service,
  );
  const title = booking
    ? "Book a Service"
    : quote
      ? "Request a Quotation"
      : "Send a message";
  return (
    <div
      ref={root}
      className={
        contact
          ? "panel"
          : booking
            ? "booking intake wrap section"
            : "intake wrap section"
      }
    >
      {booking && (
        <div className="booking-visual">
          <Tag>{info.name}</Tag>
          <h1>
            {title}
            <em>.</em>
          </h1>
          <VehiclePreview
            details={d}
            onChoose={step === 0 ? (v) => change("colour", v) : undefined}
          />
        </div>
      )}
      <div className={booking ? "booking-body" : undefined}>
        {quote && (
          <>
            <Tag>{info.name}</Tag>
            <h1>
              {title}
              <em>.</em>
            </h1>
          </>
        )}
        {booking && (
          <ol className="steps">
            {steps.map((s, i) => (
              <li
                className={i <= step ? "lit" : ""}
                aria-current={step === i ? "step" : undefined}
                key={s}
              >
                {s}
              </li>
            ))}
          </ol>
        )}
        {preview && !ref && (
          <p className="note">
            Preview only · Use sample details. Nothing is sent or saved.
          </p>
        )}
        {demo && !booking && (
          <p className="note">
            Demo mode · Use sample details only. Requests stay in this browser
            and won’t reach a workshop.
          </p>
        )}
        {recovery && (ref || (booking && step !== 1)) && <RecoveryContact />}
        {ref ? (
          <div role="status" className="success">
            <CircleCheck />
            <h3>
              {preview
                ? "Request preview"
                : demo
                  ? "Demo request saved"
                  : booking
                    ? "Appointment requested"
                    : quote
                      ? "Quotation requested"
                      : "Message received"}
            </h3>
            {preview ? (
              <p>No request was sent or saved. No time was reserved.</p>
            ) : (
              <p>
                Reference <strong>{ref.slice(0, 12).toUpperCase()}</strong>
              </p>
            )}
            {booking && !preview && (
              <p>Your preferred time is pending workshop confirmation.</p>
            )}
            <dl>
              {(Object.keys(names) as Key[])
                .filter((k) => d[k])
                .map((k) => (
                  <div key={k}>
                    <dt>
                      {contact && k === "message"
                        ? "Message"
                        : k === "time"
                          ? "Time"
                          : names[k]}
                    </dt>
                    <dd>{d[k]}</dd>
                  </div>
                ))}
            </dl>
            {photos.length > 0 && <p>{photos.length} photo(s) attached</p>}
            <a className="btn outline mt-5" href="/">
              Return Home
            </a>
          </div>
        ) : (
          <form
            method="post"
            key={step}
            onSubmit={submit}
            className={contact ? "" : "panel"}
          >
            {booking && <h3>{steps[step]}</h3>}
            {(quote || (booking && step === 0)) && (
              <div className="formgrid">
                <VehicleFields
                  make={d.make}
                  model={d.model}
                  year={d.year}
                  shortcuts={booking}
                  onChange={(make, model) => {
                    set((prev) => ({ ...prev, make, model }));
                    fail("");
                  }}
                />
                {field("year")}
                {field("registration")}
                {field("mileage")}
              </div>
            )}
            {(quote || (booking && step === 1)) && (
              <label>
                Service
                <select
                  required
                  value={d.service}
                  onChange={(e) => change("service", e.target.value)}
                >
                  <option value="">Choose a service</option>
                  {services
                    .filter((s) => s.enabled)
                    .map((s) => (
                      <option key={s.slug}>{s.name}</option>
                    ))}
                  <option>Other / Not sure</option>
                </select>
              </label>
            )}
            {recovery && (quote || step === 1) && <RecoveryContact />}
            {(quote || contact || step === 1) && (
              <label>
                {contact ? "Message" : "Problem description"}
                <textarea
                  required
                  maxLength={2500}
                  value={d.message}
                  placeholder={
                    contact
                      ? "How can we help?"
                      : recovery
                        ? "Include the pickup location, vehicle condition and destination."
                        : "What would you like us to check?"
                  }
                  onChange={(e) => change("message", e.target.value)}
                />
              </label>
            )}
            {(quote || step === 1) && (
              <>
                <label className="upload">
                  <Upload /> Add photos (optional)
                  <small>Up to 3 JPEG, PNG or WebP files, 5 MB each</small>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={busy}
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      e.target.value = "";
                      if (files.length + photos.length > 3) {
                        fail("You can attach up to 3 photos.");
                        return;
                      }
                      wait(true);
                      fail("");
                      try {
                        attach([
                          ...photos,
                          ...(await Promise.all(
                            files.map(async (f) =>
                              read(await compress(f, true)),
                            ),
                          )),
                        ]);
                      } catch (e) {
                        fail(message(e));
                      } finally {
                        wait(false);
                      }
                    }}
                  />
                </label>
                <div className="flex gap-2">
                  {photos.map((p, i) => (
                    <button
                      className="relative"
                      type="button"
                      aria-label="Remove photo"
                      key={i}
                      disabled={busy}
                      onClick={() => attach(photos.filter((_, j) => j !== i))}
                    >
                      <img
                        className="size-24 object-cover"
                        src={p}
                        alt="Attachment"
                      />
                      <X className="absolute top-0 right-0 bg-black" />
                    </button>
                  ))}
                </div>
              </>
            )}
            {booking && step === 2 && (
              <>
                <div className="formgrid">
                  {field("date")}
                  <label>
                    Available time
                    <select
                      required
                      value={d.time}
                      onChange={(e) => change("time", e.target.value)}
                    >
                      <option value="">
                        {!d.date
                          ? "Select date first"
                          : !slots
                            ? "Checking…"
                            : slots.length
                              ? "Select time"
                              : "No times available"}
                      </option>
                      {slots?.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <small>
                  Workshop time · {info.timezone}
                  {d.date && slots?.length === 0
                    ? " · Please choose another day."
                    : ""}
                </small>
              </>
            )}
            {(!booking || step === 2) && (
              <div className="formgrid">
                {field("name")}
                {field("phone")}
                {field("email")}
              </div>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <div className="actions">
              {booking && step > 0 && (
                <button
                  className="btn outline"
                  type="button"
                  disabled={busy}
                  onClick={() => jump(step - 1)}
                >
                  Back
                </button>
              )}
              <button type="submit" disabled={busy || !ready} className="btn">
                {busy
                  ? "Processing…"
                  : !ready
                    ? "Loading…"
                    : preview && (!booking || step === 2)
                      ? "Preview Request"
                      : contact
                        ? "Send Message"
                        : quote
                          ? "Request Quotation"
                          : step < 2
                            ? "Continue"
                            : "Request Appointment"}
              </button>
            </div>
          </form>
        )}
        {booking && demo && (
          <p className="note">
            Demo mode · Use sample details only. Requests stay in this browser
            and won’t reach a workshop.
          </p>
        )}
      </div>
    </div>
  );
}
