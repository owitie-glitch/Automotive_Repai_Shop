"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Printer, Trash2 } from "lucide-react";
import { useSite, Tag } from "./shell";
import { demo } from "@/lib/store";
import { clock, Entry, message } from "@/lib/model";
import {
  Bill,
  Invoice,
  changeStatus,
  BillingDocument,
  Register,
  documents,
  issue,
  money,
  reference,
  totals,
} from "@/lib/billing";

export function PrintButton({ title }: { title: string }) {
  return (
    <button
      className="btn outline"
      onClick={() => {
        const old = document.title;
        try {
          document.title = title;
          window.print();
        } finally {
          document.title = old;
        }
      }}
    >
      <Printer size={17} />
      Print / Save PDF
    </button>
  );
}

export default function Billing({
  register,
  source,
  startNew,
  onRequests,
}: {
  register: Register;
  source?: Entry;
  startNew: boolean;
  onRequests?: () => void;
}) {
  const quote = register === "quotations";
  const noun = quote ? "quotation" : "invoice";
  const [creating, create] = useState(startNew);
  const [request, setRequest] = useState(source);
  const [fromList, setFromList] = useState(!startNew);
  const [selected, select] = useState<BillingDocument>();
  const [query, search] = useState("");
  const [rows, load] = useState<BillingDocument[]>([]);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  async function refresh() {
    fail("");
    wait(true);
    try {
      load(await documents(register));
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!creating && !selected) refresh();
  }, [creating, selected, register]);
  function back() {
    create(false);
    select(undefined);
    fail("");
  }
  async function settle(inv: Invoice, status: "Paid" | "Void") {
    if (
      !window.confirm(
        status === "Paid"
          ? "Confirm full payment of " +
              money(totals(inv.bill).total) +
              "? This action is final."
          : "Void " + reference(inv.number) + "? This action is final.",
      )
    )
      return;
    fail("");
    wait(true);
    try {
      select(await changeStatus(inv.id, status));
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  const matches = rows.filter((i) =>
    [
      reference(i.number, register),
      i.status,
      i.bill.customer,
      i.bill.vehicle,
      i.bill.registration,
      i.request_id,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  if (creating)
    return (
      <BillingForm
        register={register}
        source={request}
        back={onRequests && !fromList ? onRequests : back}
        saved={(inv) => {
          create(false);
          select(inv);
          search("");
          window.scrollTo(0, 0);
          fail("");
        }}
      />
    );
  return (
    <section className="billing stack">
      {onRequests && (
        <button className="textlink justify-self-start" onClick={onRequests}>
          <ArrowLeft size={16} />
          Quotation requests
        </button>
      )}
      {selected ? (
        <>
          <div className="actions">
            <button className="btn outline" disabled={busy} onClick={back}>
              <ArrowLeft size={16} />
              {quote ? "Saved quotations" : "All invoices"}
            </button>
            <PrintButton title={reference(selected.number, register)} />
            {selected.status === "Unpaid" && (
              <>
                <button
                  disabled={busy}
                  className="btn"
                  onClick={() => settle(selected, "Paid")}
                >
                  Mark paid
                </button>
                <button
                  disabled={busy}
                  className="btn outline"
                  onClick={() => settle(selected, "Void")}
                >
                  Void invoice
                </button>
              </>
            )}
          </div>
          <PrintableDocument record={selected} register={register} />
        </>
      ) : (
        <>
          <div className="actions">
            <label className="grow">
              Search {register}
              <input
                type="search"
                placeholder="Reference, customer, registration or status"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <button className="btn outline" disabled={busy} onClick={refresh}>
              Refresh
            </button>
            <button
              className="btn"
              onClick={() => {
                fail("");
                setFromList(true);
                setRequest(undefined);
                create(true);
              }}
            >
              <Plus size={17} />
              New {noun}
            </button>
          </div>
          {busy ? (
            <p>Loading {register}…</p>
          ) : (
            !error &&
            (matches.length ? (
              <div className="invoice-list">
                {matches.map((i) => (
                  <button key={i.id} onClick={() => select(i)}>
                    <span>
                      <strong>{reference(i.number, register)}</strong>
                      <small>{i.issued}</small>
                    </span>
                    <span>
                      {i.bill.customer}
                      <small>
                        {[i.bill.vehicle, i.bill.registration]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                    <span>{money(totals(i.bill).total)}</span>
                    <span className="bill-status" data-status={i.status}>
                      {i.status}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p>
                {query
                  ? "No matching " + register + "."
                  : quote
                    ? "No saved quotations yet. Choose New quotation or start from a customer request."
                    : "No invoices yet. Start here or create one from an appointment or quotation."}
              </p>
            ))
          )}
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  );
}

const newItem = () => ({ description: "", quantity: "1", price: "" });
const cents = (v: string) => Math.round(Number(v) * 100);
function defaultExpiry(day: string) {
  if (!day) return "";
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + 14);
  return date.toISOString().slice(0, 10);
}
function BillingForm({
  register,
  source,
  back,
  saved,
}: {
  register: Register;
  source?: Entry;
  back: () => void;
  saved: (inv: BillingDocument) => void;
}) {
  const {
    config: { info },
  } = useSite();
  const quote = register === "quotations";
  const d = source?.details;
  const today = clock(info).date;
  const [issued, setIssued] = useState(today),
    [due, setDue] = useState(quote ? defaultExpiry(today) : today);
  const [lines, setLines] = useState([
    { ...newItem(), description: d?.service ?? "" },
  ]);
  const [discount, setDiscount] = useState(""),
    [tax, setTax] = useState("");
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [documentId] = useState(() => crypto.randomUUID());
  const amounts = {
    items: lines.map((l) => ({
      description: l.description.trim(),
      quantity: Number(l.quantity),
      price: cents(l.price),
    })),
    discount: cents(discount),
    taxRate: cents(tax),
  };
  const summary = totals(amounts);
  function edit(i: number, values: Partial<(typeof lines)[number]>) {
    setLines(lines.map((l, n) => (n === i ? { ...l, ...values } : l)));
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    const { name, address, email, phone } = info;
    const bill: Bill = {
      shop: { name, address, email, phone },
      customer: value("customer"),
      phone: value("phone"),
      email: value("email"),
      registration: value("registration"),
      vehicle: value("vehicle"),
      notes: value("notes"),
      ...amounts,
    };
    if (!bill.customer || bill.items.some((l) => !l.description))
      return fail("Enter a customer and a description for each item.");
    if (summary.total <= 0 || summary.subtotal > 900000000000)
      return fail(
        "Check the item amounts and discount. The total must be positive and the subtotal cannot exceed KES 9 billion.",
      );
    if (
      !quote &&
      !window.confirm(
        "Issue an invoice for " +
          money(summary.total) +
          " to " +
          bill.customer +
          "? To correct an issued invoice, void it and issue a replacement.",
      )
    )
      return;
    wait(true);
    fail("");
    try {
      saved(
        await issue(
          {
            id: documentId,
            request_id: source?.id ?? null,
            issued,
            due,
            bill,
          },
          register,
        ),
      );
    } catch (e) {
      fail(message(e));
      wait(false);
    }
  }
  return (
    <form className="billing panel" onSubmit={submit}>
      <Tag>
        {source
          ? (source.kind === "booking" ? "Appointment" : "Quotation request") +
            " · " +
            source.id.slice(0, 12).toUpperCase()
          : quote
            ? "New quotation"
            : "New invoice"}
      </Tag>
      {quote && (
        <p className="note">
          Enter your prices in KES. Generating a quotation saves a copy for
          printing or PDF export. The customer won’t be charged or emailed.
        </p>
      )}
      {quote && d?.message && (
        <div>
          <strong>Customer request</strong>
          <p className="whitespace-pre-wrap">{d.message}</p>
        </div>
      )}
      <h3>Customer and vehicle</h3>
      <div className="bill-grid">
        <label>
          Customer name
          <input
            name="customer"
            required
            maxLength={160}
            defaultValue={d?.name}
          />
        </label>
        <label>
          Phone number
          <input
            name="phone"
            type="tel"
            maxLength={50}
            defaultValue={d?.phone}
          />
        </label>
        <label>
          Email address
          <input
            name="email"
            type="email"
            maxLength={254}
            defaultValue={d?.email}
          />
        </label>
        <label>
          Vehicle
          <input
            name="vehicle"
            maxLength={180}
            defaultValue={[d?.year, d?.make, d?.model]
              .filter(Boolean)
              .join(" ")}
          />
        </label>
        <label>
          Registration number
          <input
            name="registration"
            maxLength={60}
            defaultValue={d?.registration}
          />
        </label>
        <label>
          Issue date
          <input
            type="date"
            required
            value={issued}
            onChange={(e) => {
              const v = e.target.value;
              setIssued(v);
              if (quote && (v > due || due === defaultExpiry(issued)))
                setDue(defaultExpiry(v));
              else if (!quote && (v > due || issued === due)) setDue(v);
            }}
          />
        </label>
        <label>
          {quote ? "Valid until" : "Due date"}
          <input
            type="date"
            required
            min={issued}
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </label>
      </div>
      <h3>Parts and labour</h3>
      {lines.map((l, i) => (
        <div className="bill-line" key={i}>
          <label>
            Description
            <input
              required
              maxLength={180}
              value={l.description}
              onChange={(e) => edit(i, { description: e.target.value })}
            />
          </label>
          <label>
            Quantity
            <input
              type="number"
              min="1"
              max="9999"
              required
              value={l.quantity}
              onChange={(e) => edit(i, { quantity: e.target.value })}
            />
          </label>
          <label>
            Unit price (KES)
            <input
              type="number"
              step="0.01"
              min="0"
              max="99999999.99"
              required
              value={l.price}
              onChange={(e) => edit(i, { price: e.target.value })}
            />
          </label>
          <strong>{money(amounts.items[i].price * Number(l.quantity))}</strong>
          {lines.length > 1 && (
            <button
              type="button"
              aria-label={"Remove item " + (i + 1)}
              onClick={() => setLines(lines.filter((_, n) => n !== i))}
            >
              <Trash2 size={19} />
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        className="btn outline justify-self-start"
        disabled={lines.length >= 100}
        onClick={() => setLines([...lines, newItem()])}
      >
        <Plus size={16} />
        Add item
      </button>
      <div className="bill-grid">
        <label>
          Discount (KES)
          <input
            type="number"
            min="0"
            max={summary.subtotal / 100}
            step="0.01"
            placeholder="0"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
          />
        </label>
        <label>
          Tax rate (%)
          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            placeholder="0"
            value={tax}
            onChange={(e) => setTax(e.target.value)}
          />
        </label>
      </div>
      <label>
        {quote ? "Notes and quotation terms" : "Notes and payment instructions"}
        <textarea name="notes" maxLength={1500} />
      </label>
      <Summary bill={amounts} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="btn" disabled={busy}>
          {busy ? "Saving…" : quote ? "Generate quotation" : "Generate invoice"}
        </button>
        <button
          type="button"
          className="btn outline"
          disabled={busy}
          onClick={back}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function Summary({
  bill,
}: {
  bill: Pick<Bill, "items" | "discount" | "taxRate">;
}) {
  const { subtotal, tax, total } = totals(bill);
  return (
    <dl className="bill-total">
      <dt>Subtotal</dt>
      <dd>{money(subtotal)}</dd>
      <dt>Discount</dt>
      <dd>{money(bill.discount)}</dd>
      <dt>Tax ({bill.taxRate / 100}%)</dt>
      <dd>{money(tax)}</dd>
      <dt>Total</dt>
      <dd>{money(total)}</dd>
    </dl>
  );
}

function PrintableDocument({
  record: i,
  register,
}: {
  record: BillingDocument;
  register: Register;
}) {
  const quote = register === "quotations";
  const b = i.bill;
  return (
    <article className="document panel stack">
      <div className="doc-row">
        <div>
          <Tag>
            {quote
              ? demo
                ? "Demo quotation"
                : "Quotation"
              : demo
                ? "Demo invoice"
                : "Invoice"}
          </Tag>
          <h3>{reference(i.number, register)}</h3>
          <span className="bill-status" data-status={i.status}>
            {i.status}
          </span>
        </div>
        <div>
          <strong>{b.shop.name}</strong>
          <div>{b.shop.address}</div>
          {[b.shop.phone, b.shop.email].filter(Boolean).join(" · ")}
        </div>
      </div>
      <div className="doc-row">
        <div>
          <small>{quote ? "Prepared for" : "Bill to"}</small>
          <strong>{b.customer}</strong>
          <div>{[b.phone, b.email].filter(Boolean).join(" · ")}</div>
          <div>{[b.vehicle, b.registration].filter(Boolean).join(" · ")}</div>
        </div>
        <div>
          Issued {i.issued}
          <br />
          {quote ? "Valid until" : "Due"} {i.due}
          {i.request_id && (
            <small>Request {i.request_id.slice(0, 12).toUpperCase()}</small>
          )}
        </div>
      </div>
      <div className="doc-table">
        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th>Unit price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {b.items.map((l, n) => (
              <tr key={n}>
                <td>{l.description}</td>
                <td>{l.quantity}</td>
                <td>{money(l.price)}</td>
                <td>{money(l.price * l.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Summary bill={b} />
      {quote && (
        <small>This quotation is an estimate. No payment is due.</small>
      )}
      {b.notes && <div className="whitespace-pre-wrap">{b.notes}</div>}
    </article>
  );
}
