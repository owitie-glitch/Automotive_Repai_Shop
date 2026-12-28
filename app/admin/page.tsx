"use client";
import { useEffect, useState } from "react";
import {
  db,
  demo,
  preview,
  entries,
  persist,
  photoURL,
  occupied,
} from "@/lib/store";
import { Entry, clock, times, message } from "@/lib/model";
import { useSite, Logo, Tag } from "@/components/shell";
import Billing from "@/components/billing";
import { Plus, Files } from "lucide-react";
import Reports from "@/components/reports";
import "./billing.css";
import Editor from "@/components/editor";
type Role = "admin" | "staff";
const tabs = [
  "Appointments",
  "Quotations",
  "Messages",
  "Customers",
  "Vehicles",
  "Invoices",
  "Reports",
  "Services",
  "Gallery",
  "Business settings",
  "Reviews",
];
export default function Admin() {
  const [role, login] = useState<Role | null>(null),
    [err, fail] = useState(""),
    [busy, wait] = useState(false);
  const { ready } = useSite();
  useEffect(() => {
    if (!db || preview) return;
    let expiryTimer: ReturnType<typeof setTimeout> | undefined;
    const { data } = db.auth.onAuthStateChange((event, session) => {
      clearTimeout(expiryTimer);
      const r = session?.user.app_metadata.workshop_role;
      const until = session?.user.app_metadata.workshop_expires_at;
      if (until !== undefined) {
        const checkExpiry = () => {
          const remaining = until * 1000 - Date.now();
          if (!Number.isInteger(until) || until >= 1e12 || remaining <= 0) {
            login(null);
            fail("Temporary workshop access has expired.");
            return false;
          }
          expiryTimer = setTimeout(checkExpiry, Math.min(remaining, 2147483647));
          return true;
        };
        if (!checkExpiry()) return;
      }
      login(r === "admin" || r === "staff" ? r : null);
      if (session && r !== "admin" && r !== "staff")
        fail("This account has no workshop access.");
    });
    return () => {
      clearTimeout(expiryTimer);
      data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (!role || !db) return;
    const client = db;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          login(null);
          fail("Session locked after 15 minutes of inactivity. Sign in again.");
          void client.auth.signOut({ scope: "local" });
        },
        15 * 60 * 1000,
      );
    };
    const events = ["pointerdown", "keydown", "scroll"];
    events.forEach((event) => window.addEventListener(event, reset));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, reset));
    };
  }, [role]);
  if (preview)
    return (
      <div className="wrap dashboard pb-20">
        <div className="adminbar">
          <Logo />
        </div>
        <section className="login panel">
          <Tag>Workshop access</Tag>
          <h2>Staff sign-in is paused</h2>
          <p>The workshop dashboard is closed during this preview.</p>
          <a href="/" className="btn outline">
            Return Home
          </a>
        </section>
      </div>
    );
  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    fail("");
    wait(true);
    const form = new FormData(e.currentTarget);
    try {
      if (demo) login(form.get("role") as Role);
      else {
        const { error } = await db!.auth.signInWithPassword({
          email: String(form.get("email")),
          password: String(form.get("password")),
        });
        if (error) throw error;
      }
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="wrap dashboard pb-20">
      <div className="adminbar">
        <Logo />
        {role && (
          <button
            className="btn outline"
            onClick={async () => {
              login(null);
              await db?.auth.signOut();
            }}
          >
            Sign out
          </button>
        )}
      </div>
      {role && ready ? (
        <Board key={role} role={role} />
      ) : (
        <form method="post" className="login panel" onSubmit={signIn}>
          <Tag>Workshop access</Tag>
          <h2>Staff sign in</h2>
          {demo ? (
            <>
              <p className="note">
                Local demo. Anyone using this browser can view its sample data.
                Choose a role to preview permissions.
              </p>
              <label>
                Preview role
                <select name="role">
                  <option value="admin">Administrator</option>
                  <option value="staff">Service advisor</option>
                </select>
              </label>
            </>
          ) : (
            <>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="username"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  required
                  autoComplete="current-password"
                />
              </label>
            </>
          )}
          {err && (
            <div className="error" role="alert">
              {err}
            </div>
          )}
          <button className="btn" disabled={busy || !ready}>
            {busy || !ready ? "Loading…" : demo ? "Enter Demo" : "Sign in"}
          </button>
        </form>
      )}
    </div>
  );
}
function Board({ role }: { role: Role }) {
  const [source, setSource] = useState<Entry>();
  const [quotationView, setQuotationView] = useState<
    "requests" | "new" | "saved"
  >("requests");
  function showQuotes(view: "requests" | "new" | "saved", entry?: Entry) {
    setSource(entry);
    setQuotationView(view);
    window.scrollTo(0, 0);
  }
  const [tab, open] = useState(0),
    [all, load] = useState<Entry[]>([]),
    [err, fail] = useState(""),
    [q, search] = useState(""),
    [busy, wait] = useState(true);
  async function refresh() {
    wait(true);
    fail("");
    try {
      load(await entries());
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  const filtered = all.filter(
    (e) =>
      (tab >= 3 || e.kind === ["booking", "quote", "contact"][tab]) &&
      JSON.stringify([e.id, e.details, e.status])
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const groups = Object.groupBy(
    filtered.filter((e) => tab !== 4 || e.details.registration),
    (e) =>
      (tab === 3 ? e.details.email : e.details.registration)
        .toLowerCase()
        .trim(),
  );
  return (
    <>
      <div className="mt-10">
        <Tag>
          {demo ? "Demo · " : ""}
          {role === "admin" ? "Administrator" : "Service advisor"}
        </Tag>
        <h2>Workshop dashboard</h2>
      </div>
      <div className="tabs">
        {tabs.slice(0, role === "admin" ? tabs.length : 5).map((t, i) => (
          <button
            key={t}
            onClick={() => {
              setSource(undefined);
              setQuotationView("requests");
              open(i);
              search("");
            }}
            aria-pressed={tab === i}
          >
            {t}
          </button>
        ))}
      </div>
      {role === "admin" && tab === 1 && quotationView !== "requests" ? (
        <Billing
          key={"quotations-" + quotationView}
          register="quotations"
          source={source}
          startNew={quotationView === "new"}
          onRequests={() => showQuotes("requests")}
        />
      ) : role === "admin" && tab === 5 ? (
        <Billing
          key={source?.id ?? "list"}
          register="invoices"
          source={source}
          startNew={!!source}
        />
      ) : role === "admin" && tab === 6 ? (
        <Reports />
      ) : role === "admin" && tab >= 7 ? (
        <Editor key={tab} tab={tab - 2} />
      ) : (
        <div className="stack">
          {role === "admin" && tab === 1 && (
            <div className="actions">
              <button className="btn" onClick={() => showQuotes("new")}>
                <Plus size={17} />
                New quotation
              </button>
              <button
                className="btn outline"
                onClick={() => showQuotes("saved")}
              >
                <Files size={17} />
                Saved quotations
              </button>
            </div>
          )}
          <div className="flex gap-4 items-end">
            <label className="grow">
              Search{" "}
              {tab === 1 ? "quotation requests" : tabs[tab].toLowerCase()}
              <input
                type="search"
                value={q}
                onChange={(e) => search(e.target.value)}
                placeholder="Name, registration, reference or status"
              />
            </label>
            <button className="btn outline" disabled={busy} onClick={refresh}>
              Refresh
            </button>
          </div>
          {err && (
            <p className="error" role="alert">
              {err}
            </p>
          )}
          {busy ? (
            <p>Loading records…</p>
          ) : tab < 3 ? (
            <div className="adminlist">
              {filtered.length ? (
                filtered.map((e) => (
                  <RecordCard
                    key={e.id}
                    item={e}
                    refresh={refresh}
                    onQuotation={
                      role === "admin" && e.kind === "quote"
                        ? () => showQuotes("new", e)
                        : undefined
                    }
                    onInvoice={
                      role === "admin" && e.kind !== "contact"
                        ? () => {
                            setSource(e);
                            open(5);
                            window.scrollTo(0, 0);
                          }
                        : undefined
                    }
                  />
                ))
              ) : (
                <p>
                  {tab === 1 && !q
                    ? "No customer quotation requests yet."
                    : "No matching requests."}
                </p>
              )}
            </div>
          ) : (
            <div className="adminlist">
              {Object.keys(groups).length === 0 && <p>No matching records.</p>}
              {Object.values(groups).map((group) => {
                const d = group![0].details;
                return (
                  <div key={group![0].id} className="panel">
                    <h3>{tab === 3 ? d.name : d.registration}</h3>
                    <p>
                      {tab === 3
                        ? d.email + " · " + d.phone
                        : [d.year, d.make, d.model, d.colour, d.mileage + " km"]
                            .filter(Boolean)
                            .join(" ")}
                    </p>
                    {group!.map((e) => (
                      <button
                        className="textlink text-left"
                        key={e.id}
                        onClick={() => {
                          open(["booking", "quote", "contact"].indexOf(e.kind));
                          search(e.id);
                        }}
                      >
                        {e.details.date || e.created_at.substring(0, 10)} ·{" "}
                        {tab === 3 ? e.details.registration : e.details.name} ·{" "}
                        {e.details.service || "Message"} · {e.status}
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}
function RecordCard({
  item: e,
  onQuotation,
  onInvoice,
  refresh,
}: {
  item: Entry;
  onQuotation?: () => void;
  onInvoice?: () => void;
  refresh: () => Promise<void>;
}) {
  const {
    config: { info },
  } = useSite();
  const d = e.details,
    book = e.kind === "booking";
  const [day, date] = useState(""),
    [slot, time] = useState(""),
    [busy, wait] = useState(false),
    [err, fail] = useState(""),
    [images, show] = useState<string[]>([]);
  const [available, slots] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    slots([]);
    if (day)
      occupied(day)
        .then((taken) => {
          if (active) slots(times(day, info).filter((t) => !taken.includes(t)));
        })
        .catch((e) => fail(message(e)));
    return () => {
      active = false;
    };
  }, [day, info]);
  useEffect(() => {
    Promise.all(e.photos.map(photoURL))
      .then(show)
      .catch((err) => fail(message(err)));
  }, [e]);
  async function apply(status: string) {
    if (
      status === "Cancelled" &&
      !window.confirm("Cancel this appointment and release the time?")
    )
      return;
    wait(true);
    fail("");
    try {
      await persist(
        {
          ...e,
          status,
          details:
            status === "Rescheduled" ? { ...d, date: day, time: slot } : d,
        },
        true,
      );
      await refresh();
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <article className="panel stack">
      <Tag>
        {e.status} · {e.id.slice(0, 12).toUpperCase()}
      </Tag>
      <div>
        <h3>{d.name}</h3>
        <small>Received {new Date(e.created_at).toLocaleString()}</small>
      </div>
      <div>
        <a href={"mailto:" + encodeURIComponent(d.email).replace("%40", "@")}>
          {d.email}
        </a>{" "}
        · <a href={"tel:" + d.phone}>{d.phone}</a>
      </div>
      {d.make && (
        <div>
          {d.year} {d.make} {d.model} {d.colour && "· " + d.colour} ·{" "}
          {d.registration} · {d.mileage} km
          <br />
          <strong>{d.service}</strong>
        </div>
      )}
      <div className="whitespace-pre-wrap">{d.message}</div>
      {images.length > 0 && (
        <div className="flex gap-2">
          {images.map((src, i) => (
            <a
              key={i}
              download={"attachment-" + i + ".jpg"}
              href={src}
              target="_blank"
              rel="noreferrer"
            >
              <img
                className="w-24 h-24 object-cover"
                alt={"Photo " + (i + 1)}
                src={src}
              />
            </a>
          ))}
        </div>
      )}
      {book && (
        <>
          <h3>
            {d.date} · {d.time}
          </h3>
          <small>{info.timezone}</small>
        </>
      )}
      {err && (
        <p role="alert" className="error">
          {err}
        </p>
      )}
      <div className="actions">
        {onQuotation && (
          <button onClick={onQuotation} className="btn">
            Create quotation
          </button>
        )}
        {onInvoice && (
          <button
            onClick={onInvoice}
            className={onQuotation ? "btn outline" : "btn"}
          >
            Create invoice
          </button>
        )}
        {(book
          ? ["Confirmed", "Completed", "Cancelled"]
          : ["In progress", "Closed", "Pending"]
        )
          .filter(
            (s) =>
              s !== e.status &&
              !(book && ["Cancelled", "Completed"].includes(e.status)),
          )
          .map((s) => (
            <button
              key={s}
              disabled={busy}
              onClick={() => apply(s)}
              className="btn outline"
            >
              {s === "Confirmed"
                ? "Confirm"
                : s === "Cancelled"
                  ? "Cancel"
                  : s === "Completed"
                    ? "Complete"
                    : s}
            </button>
          ))}
      </div>
      {book && e.status !== "Completed" && (
        <details>
          <summary className="cursor-pointer">Reschedule appointment</summary>
          <form
            className="mt-4"
            onSubmit={(ev) => {
              ev.preventDefault();
              apply("Rescheduled");
            }}
          >
            <label>
              New date
              <input
                required
                type="date"
                min={clock(info).date}
                value={day}
                onChange={(ev) => {
                  date(ev.target.value);
                  time("");
                }}
              />
            </label>
            <label>
              New time
              <select
                value={slot}
                required
                onChange={(ev) => time(ev.target.value)}
              >
                <option value="">
                  {day && !available.length
                    ? "No available times"
                    : "Choose a slot"}
                </option>
                {available.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <button className="btn" disabled={busy}>
              Save new appointment
            </button>
          </form>
        </details>
      )}
    </article>
  );
}
