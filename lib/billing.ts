import { get, update } from "idb-keyval";
import { db, demo } from "./store";

export type Line = { description: string; quantity: number; price: number };
export type Bill = {
  shop: { name: string; address: string; phone: string; email: string };
  customer: string;
  phone: string;
  email: string;
  vehicle: string;
  registration: string;
  notes: string;
  items: Line[];
  discount: number;
  taxRate: number;
};
export type Issue = {
  id: string;
  request_id: string | null;
  issued: string;
  due: string;
  bill: Bill;
};
export type Invoice = Issue & {
  number: number;
  status: "Unpaid" | "Paid" | "Void";
};
export type Quotation = Issue & { number: number; status: "Issued" };
export type BillingDocument = Invoice | Quotation;
export type Register = "invoices" | "quotations";
export const reference = (n: number, register: Register = "invoices") =>
  (register === "quotations" ? "QUO-" : "INV-") + String(n).padStart(5, "0");
const formatter = new Intl.NumberFormat("en-KE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const money = (cents: number) => "KES " + formatter.format(cents / 100);
export function totals(bill: Pick<Bill, "items" | "discount" | "taxRate">) {
  // All amounts are in cents and the rate is in hundredths of one percent.
  const subtotal = bill.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const taxable = subtotal - bill.discount;
  const tax = Math.round((taxable * bill.taxRate) / 10000);
  return { subtotal, tax, total: taxable + tax };
}
export function invoices(): Promise<Invoice[]> {
  return documents("invoices");
}
export function documents(register: "invoices"): Promise<Invoice[]>;
export function documents(register: "quotations"): Promise<Quotation[]>;
export function documents(register: Register): Promise<BillingDocument[]>;
export async function documents(
  register: Register,
): Promise<BillingDocument[]> {
  if (demo) return (await get(register)) ?? [];
  const list: BillingDocument[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db!
      .from(register)
      .select("*")
      .order("number", { ascending: false })
      .range(offset, offset + 499);
    if (error) throw Error(error.message);
    list.push(...data);
    if (data.length < 500) return list;
  }
}
export async function issue(
  data: Issue,
  register: Register,
): Promise<BillingDocument> {
  if (demo) {
    let result!: BillingDocument;
    await update(register, (rows: BillingDocument[] = []) => {
      result = {
        ...data,
        number: (rows[0]?.number ?? 0) + 1,
        status: register === "quotations" ? "Issued" : "Unpaid",
      };
      return [result, ...rows];
    });
    return result;
  }
  const result = await db!.from(register).insert(data).select().single();
  if (result.error) throw Error(result.error.message);
  return result.data;
}
export async function changeStatus(
  id: string,
  status: "Paid" | "Void",
): Promise<Invoice> {
  const conflict =
    "This invoice changed. Refresh the invoice list to see its current status.";
  if (demo) {
    let result: Invoice | undefined;
    await update("invoices", (rows: Invoice[] = []) =>
      rows.map((row) => {
        if (row.id !== id || row.status !== "Unpaid") return row;
        result = { ...row, status };
        return result;
      }),
    );
    if (!result) throw Error(conflict);
    return result;
  }
  const result = await db!
    .from("invoices")
    .update({ status })
    .eq("id", id)
    .eq("status", "Unpaid")
    .select()
    .maybeSingle();
  if (result.error) throw Error(result.error.message);
  if (!result.data) throw Error(conflict);
  return result.data;
}
