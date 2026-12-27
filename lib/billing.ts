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
export const reference = (n: number) => "INV-" + String(n).padStart(5, "0");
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
export async function invoices(): Promise<Invoice[]> {
  if (demo) return (await get("invoices")) ?? [];
  const list: Invoice[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db!
      .from("invoices")
      .select("*")
      .order("number", { ascending: false })
      .range(offset, offset + 499);
    if (error) throw Error(error.message);
    list.push(...data);
    if (data.length < 500) return list;
  }
}
export async function issue(data: Issue): Promise<Invoice> {
  if (demo) {
    let result!: Invoice;
    await update("invoices", (rows: Invoice[] = []) => {
      result = {
        ...data,
        number: (rows[0]?.number ?? 0) + 1,
        status: "Unpaid",
      };
      return [result, ...rows];
    });
    return result;
  }
  const result = await db!.from("invoices").insert(data).select().single();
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
