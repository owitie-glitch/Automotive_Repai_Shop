"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { Invoice, invoices, money, reference, totals } from "@/lib/billing";
import { clock, Entry, message } from "@/lib/model";
import { demo, entries } from "@/lib/store";
import { PrintButton } from "./invoices";
import { Tag, useSite } from "./shell";

type Report = {
  columns: string[];
  rows: string[][];
  metrics: [string, string][];
};
const types = ["Invoices", "Appointments", "Quotations", "Services"] as const;
type Kind = (typeof types)[number];
function invoiceReport(list: Invoice[]): Report {
  let paid = 0,
    unpaid = 0;
  const rows = list.map((i) => {
    const { total } = totals(i.bill);
    if (i.status === "Paid") paid += total;
    if (i.status === "Unpaid") unpaid += total;
    return [
      reference(i.number),
      i.issued,
      i.due,
      i.bill.customer,
      i.bill.registration,
      i.status,
      (total / 100).toFixed(2),
    ];
  });
  return {
    columns: [
      "Invoice",
      "Issued",
      "Due",
      "Customer",
      "Registration",
      "Status",
      "Total (KES)",
    ],
    rows,
    metrics: [
      ["Billed", money(paid + unpaid)],
      ["Paid", money(paid)],
      ["Outstanding", money(unpaid)],
    ],
  };
}
function workReport(
  list: Entry[],
  kind: Kind,
  date: (e: Entry) => string,
): Report {
  const count = (s: string) =>
    String(list.filter((e) => e.status === s).length);
  if (kind === "Services") {
    const groups = Object.groupBy(
      list,
      (e) => e.details.service || "Unspecified",
    );
    const rows = Object.entries(groups)
      .map(([name, items]) => {
        const done = items!.filter((e) => e.status === "Completed").length;
        const cancelled = items!.filter((e) => e.status === "Cancelled").length;
        return [
          name,
          String(items!.length),
          String(done),
          String(cancelled),
          String(items!.length - done - cancelled),
        ];
      })
      .sort((a, b) => Number(b[1]) - Number(a[1]));
    return {
      columns: ["Service", "Appointments", "Completed", "Cancelled", "Open"],
      rows,
      metrics: [
        ["Services", String(rows.length)],
        ["Appointments", String(list.length)],
        ["Completed", count("Completed")],
      ],
    };
  }
  const quote = kind === "Quotations";
  return {
    columns: [
      quote ? "Received" : "Scheduled",
      "Reference",
      "Customer",
      "Vehicle",
      "Service",
      "Status",
    ],
    rows: list.map((e) => [
      date(e) + (quote ? "" : " " + e.details.time),
      e.id.slice(0, 12).toUpperCase(),
      e.details.name,
      [e.details.make, e.details.model, e.details.registration]
        .filter(Boolean)
        .join(" "),
      e.details.service,
      e.status,
    ]),
    metrics: quote
      ? [
          ["Requests", String(list.length)],
          ["In progress", count("In progress")],
          ["Closed", count("Closed")],
        ]
      : [
          ["Appointments", String(list.length)],
          ["Completed", count("Completed")],
          ["Cancelled", count("Cancelled")],
        ],
  };
}
function download(report: Report, title: string, period: string) {
  const encode = (value: string) => {
    const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const rows = [
    [title, period],
    ...report.metrics,
    [],
    report.columns,
    ...report.rows,
  ];
  const csv = rows.map((row) => row.map(encode).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = title + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export default function Reports() {
  const {
    config: { info },
  } = useSite();
  const [kind, choose] = useState<Kind>("Invoices"),
    [from, start] = useState(""),
    [to, end] = useState("");
  const [result, show] = useState<Report>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const dates =
    kind === "Invoices"
      ? "issue date"
      : kind === "Quotations"
        ? "date received"
        : "appointment date";
  const period =
    from || to
      ? [from || "Start", "to", to || "latest"].join(" ")
      : "All dates";
  const titles = {
    Invoices: "Invoice summary",
    Appointments: "Appointment report",
    Quotations: "Quotation requests",
    Services: "Service volume",
  };
  const title = (demo ? "Demo · " : "") + titles[kind];
  async function generate(e: React.FormEvent) {
    e.preventDefault();
    fail("");
    show(undefined);
    wait(true);
    const included = (day: string) =>
      (!from || day >= from) && (!to || day <= to);
    try {
      if (kind === "Invoices") {
        show(
          invoiceReport((await invoices()).filter((i) => included(i.issued))),
        );
      } else {
        const fmt = new Intl.DateTimeFormat("sv-SE", {
          timeZone: info.timezone,
        });
        const date = (e: Entry) =>
          kind === "Quotations"
            ? fmt.format(new Date(e.created_at))
            : e.details.date;
        const records = (await entries())
          .filter(
            (e) =>
              e.kind === (kind === "Quotations" ? "quote" : "booking") &&
              included(date(e)),
          )
          .sort((a, b) => date(b).localeCompare(date(a)));
        show(workReport(records, kind, date));
      }
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <section className="billing stack">
      <form
        onSubmit={generate}
        onChange={() => {
          show(undefined);
          fail("");
        }}
      >
        <fieldset disabled={busy} className="actions">
          <label className="grow">
            Report type
            <select
              value={kind}
              onChange={(e) => choose(e.target.value as Kind)}
            >
              {types.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="grow">
            From
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => start(e.target.value)}
            />
          </label>
          <label className="grow">
            To
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => end(e.target.value)}
            />
          </label>
          <button className="btn">
            {busy ? "Generating…" : "Generate report"}
          </button>
        </fieldset>
        <p className="note">
          Filter by {dates}. Leave both dates blank to include all records.
        </p>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {result && (
        <>
          <div className="actions">
            <PrintButton title={title} />
            <button
              className="btn outline"
              onClick={() => download(result, title, period)}
            >
              <Download size={16} />
              Download CSV
            </button>
          </div>
          <article className="document stack panel">
            <div className="doc-row">
              <div>
                <Tag>{info.name}</Tag>
                <h3>{title}</h3>
              </div>
              <div>
                {period}
                <small>
                  By {dates} · Generated {clock(info).date}
                </small>
              </div>
            </div>
            <div className="bill-grid">
              {result.metrics.map(([name, value]) => (
                <div key={name}>
                  <small>{name}</small>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            {kind === "Invoices" && (
              <small>
                Totals exclude void invoices. Paid and outstanding reflect the
                current status of invoices issued in the period.
              </small>
            )}
            {result.rows.length ? (
              <div className="doc-table">
                <table>
                  <thead>
                    <tr>
                      {result.columns.map((c) => (
                        <th key={c}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, i) => (
                      <tr key={i}>
                        {row.map((v, j) => (
                          <td key={j}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p role="status">No matching records for this period.</p>
            )}
          </article>
        </>
      )}
    </section>
  );
}
