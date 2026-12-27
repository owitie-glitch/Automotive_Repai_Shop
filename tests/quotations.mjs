import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";

const site = process.env.TEST_URL || "http://127.0.0.1:3100";
const engine = process.env.BROWSER || "chrome";
const b =
  engine === "firefox"
    ? await firefox.launch()
    : engine === "webkit"
      ? await webkit.launch()
      : await chromium.launch({ channel: "chrome" });
const p = await b.newPage({
  reducedMotion: "reduce",
  viewport: { width: 1280, height: 900 },
});
p.setDefaultTimeout(15000);
const go = (path) => p.goto(site + path, { waitUntil: "networkidle" });
const btn = (name) => p.getByRole("button", { name, exact: true });
const field = (name) => p.getByLabel(name, { exact: true });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const admin = async () => {
  await go("/admin/");
  await btn("Enter Demo").click();
  await btn("Quotations").click();
};
try {
  await admin();
  await btn("New quotation").click();
  await field("Customer name").fill("Sample workshop visitor");
  await field("Description").fill("Wheel alignment");
  await field("Unit price (KES)").fill("1200.50");
  const issued = await field("Issue date").inputValue();
  const expiry = await field("Valid until").inputValue();
  assert.equal(Date.parse(expiry) - Date.parse(issued), 14 * 86400000);
  await field("Valid until").fill("2020-01-01");
  assert.equal(
    await field("Valid until").evaluate((el) => el.checkValidity()),
    false,
  );
  await field("Valid until").fill(expiry);
  await btn("Generate quotation").click();
  await p.getByText("QUO-00001", { exact: true }).waitFor();
  assert.equal(await btn("Mark paid").count(), 0);
  await btn("Invoices").click();
  await p.getByText(/No invoices yet/).waitFor();
  await go("/quote/?service=engine-repairs");
  await p
    .getByText(/Demo mode/)
    .first()
    .waitFor();
  for (const [key, val] of Object.entries({
    make: "Honda",
    model: "Fit",
    registration: "TEST 101",
    year: "2019",
    mileage: "45000",
    name: "Sample Customer",
    phone: "+254700000123",
    email: "sample@example.com",
  })) {
    await p.locator('input[name="' + key + '"]').fill(val);
  }
  await field("Problem description").fill("Oil leak");
  await btn("Request Quotation").click();
  await p.locator(".success").waitFor();
  await p.setViewportSize({ width: 360, height: 800 });
  await admin();
  await btn("Create quotation").click();
  assert.equal(await field("Customer name").inputValue(), "Sample Customer");
  assert.equal(await field("Vehicle").inputValue(), "2019 Honda Fit");
  assert.equal(await field("Registration number").inputValue(), "TEST 101");
  assert.equal(await field("Description").inputValue(), "Engine Repairs");
  assert.equal(await field("Unit price (KES)").inputValue(), "");
  await field("Unit price (KES)").fill("1250.50");
  await btn("Add item").click();
  await field("Description").nth(1).fill("Seal");
  await field("Quantity").nth(1).fill("2");
  await field("Unit price (KES)").nth(1).fill("499.75");
  await field("Discount (KES)").fill("250");
  await field("Tax rate (%)").fill("5");
  await field("Notes and quotation terms").fill("Subject to inspection.");
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 360);
  await btn("Generate quotation").click();
  await p.getByText("QUO-00002", { exact: true }).waitFor();
  await p.getByText("KES 2,100.00", { exact: true }).waitFor();
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 360);
  await p.getByText("Subject to inspection.").waitFor();
  await p.getByText(/Request [A-F0-9-]+$/).waitFor();
  await p.evaluate(() => {
    window.print = () => {
      window.printTitle = document.title;
    };
  });
  await btn("Print / Save PDF").click();
  assert.equal(await p.evaluate(() => window.printTitle), "QUO-00002");
  await p.emulateMedia({ media: "print" });
  assert.equal(await p.locator(".tabs").isVisible(), false);
  assert.equal(await p.locator(".document").isVisible(), true);
  if (engine === "chrome")
    assert.ok((await p.pdf({ format: "A4" })).length > 1000);
  await p.emulateMedia({ media: "screen" });
  await admin();
  await btn("Saved quotations").click();
  await p.getByText("QUO-00001", { exact: true }).waitFor();
  await field("Search quotations").fill("TEST 101");
  assert.equal(await p.locator(".invoice-list button").count(), 1);
  await p.getByText("QUO-00002", { exact: true }).click();
  await p.getByText("KES 2,100.00", { exact: true }).waitFor();
  await btn("Quotation requests").click();
  await btn("Create quotation").waitFor();
  await btn("Sign out").click();
  await p.getByRole("combobox", { name: "Preview role" }).selectOption("staff");
  await btn("Enter Demo").click();
  await btn("Quotations").click();
  await p.getByText("Oil leak").waitFor();
  for (const name of ["New quotation", "Saved quotations", "Create quotation"])
    assert.equal(await btn(name).count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    engine,
    "passed standalone & linked quotation generation, pricing, date validation, saved search, PDF, mobile layout and permissions",
  );
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(-700), errors);
  throw e;
} finally {
  await b.close();
}
