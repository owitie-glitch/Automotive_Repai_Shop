"use client";

import { useId, useRef, useState } from "react";
import { PhoneCall, X } from "lucide-react";
import { blank, clock, message, times } from "@/lib/model";
import { demo, preview, persist } from "@/lib/store";
import { useSite } from "./shell";

export default function BookCall({ roadside = false }: { roadside?: boolean }) {
  const {
    config: { info },
    ready,
  } = useSite();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const slots = day ? times(day, info) : [];

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) || "").trim();
    const time = value("time");
    if (day && !times(day, info).includes(time)) {
      setError("Please choose a future time during workshop hours.");
      return;
    }
    const preference = day
      ? day + " at " + time + " (" + info.timezone + ")"
      : "Next available";
    const details = {
      ...blank,
      name: value("name"),
      email: value("email"),
      phone: value("phone"),
      message: [
        "Callback request" + (roadside ? " · Road recovery and towing" : ""),
        "Preferred time: " + preference,
        value("notes"),
      ]
        .filter(Boolean)
        .join("\n"),
    };
    setBusy(true);
    setError("");
    try {
      const id = await persist({
        id: crypto.randomUUID(),
        kind: "contact",
        status: "Pending",
        created_at: new Date().toISOString(),
        details,
        photos: [],
      });
      setReference(id.slice(0, 12).toUpperCase());
      dialog.current?.scrollTo(0, 0);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="btn"
        aria-haspopup="dialog"
        disabled={!ready}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <PhoneCall size={17} />
        Book a Call
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        className="callback panel"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        onClose={() => {
          setOpen(false);
          setDay("");
          setReference("");
          setError("");
        }}
      >
        <div className="flex items-center justify-between">
          <h3 id={title}>Book a Call</h3>
          <button
            type="button"
            className="round"
            disabled={busy}
            aria-label="Close callback form"
            onClick={() => dialog.current?.close()}
          >
            <X size={19} />
          </button>
        </div>
        {open &&
          (reference ? (
            <div role="status" className="stack mt-5">
              <strong>
                {preview
                  ? "Callback preview"
                  : demo
                    ? "Demo callback saved"
                    : "Callback requested"}
              </strong>
              {!preview && <span>Reference {reference}</span>}
              <span>
                {preview
                  ? "Nothing was sent or saved. No call will be made."
                  : demo
                    ? "This request stays in this browser. No call will be made."
                    : "Your callback is pending workshop confirmation."}
              </span>
              <button className="btn" onClick={() => dialog.current?.close()}>
                Done
              </button>
            </div>
          ) : (
            <form method="post" onSubmit={submit}>
              <p>
                {roadside
                  ? "For non-urgent enquiries only. This request won’t dispatch a tow truck."
                  : "Request a callback from the workshop. Your preferred time is subject to confirmation."}
              </p>
              {(demo || preview) && (
                <small>
                  Preview only. Use sample details. No call will be made.
                </small>
              )}
              <label>
                Full name
                <input
                  required
                  name="name"
                  autoComplete="name"
                  maxLength={120}
                  pattern=".*\S.*"
                />
              </label>
              <label>
                Phone number
                <input
                  required
                  name="phone"
                  autoComplete="tel"
                  type="tel"
                  maxLength={24}
                  pattern="(?=(?:.*[0-9]){7})[0-9+\(\) .\-]{7,24}"
                  title="Enter a phone number with at least 7 digits"
                />
              </label>
              <label>
                Email address
                <input
                  required
                  name="email"
                  autoComplete="email"
                  type="email"
                  maxLength={120}
                  pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
                />
              </label>
              <label>
                Preferred date (optional)
                <input
                  type="date"
                  min={clock(info).date}
                  value={day}
                  onChange={(e) => {
                    setDay(e.target.value);
                    setError("");
                  }}
                />
              </label>
              {day ? (
                <label>
                  Preferred time · {info.timezone}
                  <select key={day} name="time" required defaultValue="">
                    <option value="">
                      {slots.length ? "Choose a time" : "No times available"}
                    </option>
                    {slots.map((slot) => (
                      <option key={slot}>{slot}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <small>Leave the date blank for the next available call.</small>
              )}
              {day && !slots.length && (
                <small role="status">
                  Choose another date or clear the date for the next available
                  call.
                </small>
              )}
              <label>
                What can we help with? (optional)
                <textarea name="notes" maxLength={2000} rows={2} />
              </label>
              {error && (
                <div role="alert" className="error">
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={busy || (!!day && !slots.length)}
                className="btn"
              >
                {busy
                  ? "Submitting…"
                  : preview
                    ? "Preview callback"
                    : "Request callback"}
              </button>
            </form>
          ))}
      </dialog>
    </>
  );
}
