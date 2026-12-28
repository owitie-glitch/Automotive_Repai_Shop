import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
const engine = process.env.BROWSER;
const b =
  engine === "webkit"
    ? await webkit.launch()
    : engine === "firefox"
      ? await firefox.launch()
      : await chromium.launch({
          channel: process.env.BROWSER_CHANNEL || "chrome",
        });
const site = process.env.TEST_URL || "http://localhost:3100";
const p = await b.newPage({ reducedMotion: "reduce" });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 220));
});
p.setDefaultTimeout(15000);
const go = async (path) => {
  await p.goto(site + path, { waitUntil: "networkidle" });
};
const button = (name) => p.getByRole("button", { name, exact: true });
const field = (name) =>
  [
    "Service",
    "Available time",
    "New time",
    "Preview role",
    "Report type",
  ].includes(name)
    ? p.getByRole("combobox", { name, exact: true })
    : p.getByLabel(name, { exact: true });
const fill = async (d) => {
  for (const [name, value] of Object.entries(d)) await field(name).fill(value);
};
const person = {
  "Full name": "Test Person",
  "Email address": "sample@example.com",
  "Phone number": "+254 700 000 123",
};
const vehicle = {
  "Vehicle make": "Honda",
  "Vehicle model": "Fit",
  "Manufacturing year": "2019",
  "Registration number": "TEST 101",
  "Mileage (km)": "45000",
};
const day = (n) => {
  let d = new Date(Date.now() + n * 86400000);
  if (d.getUTCDay() === 0) d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};
try {
  await go("/");
  await p.getByText("Demo mode", { exact: false }).waitFor();
  for (const width of [320, 390, 720, 768, 820, 1024, 1280, 1440, 1920]) {
    await p.setViewportSize({ width, height: 900 });
    assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
  }
  for (const width of [1440, 390]) {
    await p.setViewportSize({ width, height: 844 });
    for (const [label, route] of [
      ["About Us", "/about/"],
      ["Our Services", "/services/"],
      ["Our Work", "/work/"],
      ["Contact Us", "/contact/"],
      ["Home", "/"],
    ]) {
      if (width === 390) await button("Toggle navigation").click();
      await p
        .locator("nav")
        .getByRole("link", { name: label, exact: true })
        .click();
      await p.waitForURL(site + route, { waitUntil: "networkidle" });
      assert.equal(
        await p.locator('nav [aria-current="page"]').innerText(),
        label,
      );
      assert.equal(await p.locator("main h1").count(), 1);
      assert.equal(
        await p
          .locator("footer")
          .getByRole("link", { name: label, exact: true })
          .getAttribute("href"),
        route,
      );
      assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
      assert.equal(await p.locator(".hero").count(), route === "/" ? 1 : 0);
      if (width === 390)
        assert.equal(
          await button("Toggle navigation").getAttribute("aria-expanded"),
          "false",
        );
      if (route === "/services/") {
        assert.equal(await p.locator(".service").count(), 10);
        await p.locator(".service").first().click();
        await p.waitForURL(site + "/services/engine-repairs/");
        assert.equal(
          await p.locator("nav [aria-current]").innerText(),
          "Our Services",
        );
        await p
          .getByRole("link", { name: "All Services", exact: true })
          .click();
        await p.waitForURL(site + "/services/", { waitUntil: "networkidle" });
      }
    }
  }
  console.log("Desktop and mobile page navigation passed");
  await button("Next image").click();
  await button("Previous image").click();
  const roadside = "Road Recovery, Towing & Emergencies";
  const recoveryPath = "/services/road-recovery-towing/";
  assert.equal(
    await p.locator(".recovery-shortcut").getAttribute("href"),
    recoveryPath,
  );
  await button("View All Services").click();
  await p.locator(".service").filter({ hasText: roadside }).click();
  await p.waitForURL(site + recoveryPath, { waitUntil: "networkidle" });
  assert.equal(await p.locator("main .recovery-contact a").count(), 0);
  assert.ok(
    await p
      .locator('main img[src="/images/s8.webp"]')
      .evaluate((img) => img.naturalWidth > 0),
  );
  await p.getByRole("link", { name: "Schedule a Tow" }).click();
  await p.waitForLoadState("networkidle");
  await fill(vehicle);
  await button("Continue").click();
  assert.equal(await field("Service").inputValue(), roadside);
  await p.getByPlaceholder(/pickup location/).waitFor();
  await go(recoveryPath);
  await p.locator('main a[href^="/quote/"]').click();
  await p.waitForLoadState("networkidle");
  await button("Request Quotation").waitFor();
  assert.equal(await field("Service").inputValue(), roadside);
  await go("/");
  await button("View All Services").click();
  assert.equal(await p.locator(".service").count(), 10);
  for (const s of await p
    .locator(".service")
    .evaluateAll((as) => as.map((a) => a.href)))
    assert.ok((await p.request.get(s)).ok());
  await button("Show fewer services").click();
  for (const hot of await p.locator(".hot").all()) {
    await hot.click();
    assert.equal(await hot.getAttribute("aria-pressed"), "true");
  }
  await p.locator(".sectionhead").getByText("Bodywork").click();
  await p.locator("input[type=range]").fill("23");
  await button("Before").click();
  await button("Close preview").click();
  await p.locator(".thumb").first().click();
  await p.keyboard.press("Escape");
  await fill({ ...person, Message: "Checking a sample enquiry" });
  await button("Send Message").click();
  await p.locator(".success").waitFor();
  console.log("Home, contact, services, project controls passed");
  await p.locator(".service").first().click();
  await p
    .getByRole("link", { name: "Request a Quotation", exact: true })
    .first()
    .click();
  await p.waitForLoadState("networkidle");
  await button("Request Quotation").waitFor();
  assert.equal(await field("Service").inputValue(), "Engine Repairs");
  const option = (name) => p.getByRole("option", { name, exact: true });
  await field("Vehicle model").fill("pro box");
  await option("Probox").click();
  assert.equal(await field("Vehicle make").inputValue(), "Toyota");
  await fill({ ...vehicle, ...person, "Problem description": "Oil leak" });
  await p.locator("input[type=file]").setInputFiles("public/images/p0.webp");
  await button("Remove photo").waitFor();
  await button("Request Quotation").click();
  await p.locator(".success").waitFor();
  console.log("Quotation with photo passed");
  await go("/book/");
  for (const width of [320, 390, 768, 960, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
  }
  for (const [name, id] of [
    ["Golf Mk5", "mk5"],
    ["Golf Mk6", "mk6"],
    ["Golf Mk7", "mk7"],
    ["Golf Mk8", "mk8"],
  ]) {
    await button(name).click();
    await p.locator('canvas[data-car="' + id + '"]').waitFor();
  }
  await fill({ "Vehicle make": "VW" });
  for (const [input, id] of [
    ["Golf 5", "mk5"],
    ["Golf VI", "mk6"],
    ["Golf Mark 7", "mk7"],
    ["Golf Mk 7.5 GTI", "mk7"],
  ]) {
    await field("Vehicle model").fill(input);
    assert.equal(await p.locator("canvas").getAttribute("data-car"), id);
  }
  await fill({ "Vehicle model": "Golf", "Manufacturing year": "2010" });
  assert.equal(await p.locator("canvas").getAttribute("data-car"), "mk6");
  await field("Manufacturing year").fill("2012");
  assert.equal(await p.locator("canvas").count(), 0);
  await field("Vehicle model").fill("Other car");
  await p
    .locator(".own-photo input")
    .setInputFiles("public/images/vehicles/fit.webp");
  await p.getByAltText("Your vehicle").waitFor();
  await button("Remove preview photo").click();
  await field("Vehicle model").fill("Golf Mk7");
  for (const [paint, channel] of [
    ["Red", 0],
    ["Blue", 2],
    ["Green", 1],
  ]) {
    await button(paint).click();
    await p.waitForFunction((channel) => {
      const ctx = document.querySelector("canvas")?.getContext("2d");
      if (!ctx) return false;
      const pixel = ctx.getImageData(360, 360, 1, 1).data;
      return (
        pixel[channel] > pixel[(channel + 1) % 3] + 15 &&
        pixel[channel] > pixel[(channel + 2) % 3] + 15
      );
    }, channel);
  }
  await field("Custom colour").fill("#ff55aa");
  await p.locator(".paint-picker legend").getByText("#ff55aa").waitFor();
  console.log("Preview photos, colour rendering and model matching passed");
  await p.setViewportSize({ width: 390, height: 844 });
  await go("/book/");
  const make = field("Vehicle make"),
    model = field("Vehicle model");
  await make.click();
  assert.equal(await p.locator(".car-picker [role=option]").count(), 11);
  await option("Toyota").click();
  await model.click();
  assert.equal(await p.locator(".car-picker [role=option]").count(), 35);
  assert.equal(await option("Civic").count(), 0);
  await option("Starlet").click();
  await p.locator('canvas[data-car="starlet"]').waitFor();
  await button("Red").click();
  await button("Probox").click();
  await p.getByRole("img", { name: "Toyota Probox · Red" }).waitFor();
  assert.equal(
    await p.locator(".vehicle-photo canvas").getAttribute("tabindex"),
    null,
  );
  assert.equal(
    await p
      .locator(".vehicle-preview button:not(.paint-picker button)")
      .count(),
    0,
  );
  assert.equal(await button("Red").getAttribute("aria-pressed"), "true");
  await model.fill("fielder");
  await model.press("ArrowDown");
  await model.press("Enter");
  assert.equal(await model.inputValue(), "Corolla Fielder");
  await model.fill("Prado");
  await p.locator('canvas[data-car="landcruiserprado"]').waitFor();
  await make.fill("Nis");
  await make.press("Enter");
  assert.equal(await model.inputValue(), "");
  await model.fill("xtr");
  await option("X-Trail").click();
  await p.locator('canvas[data-car="xtrail"]').waitFor();
  await make.fill("Unlisted");
  await model.fill("Custom");
  await p.locator(".own-photo").waitFor();
  assert.equal(await model.inputValue(), "Custom");
  console.log(
    "Toyota, Nissan, make filtering, aliases, keyboard and free text passed",
  );
  async function book() {
    await go("/book/");
    await fill(vehicle);
    await button("Red").click();
    await p.locator('canvas[data-car="fit"]').waitFor();
    await button("Continue").click();
    await p.getByRole("img", { name: "Honda Fit · Red" }).waitFor();
    await field("Service").selectOption("Routine Maintenance");
    await fill({ "Problem description": "Annual service" });
    await button("Continue").click();
    await field("Preferred date").fill(day(3));
    await p.locator("select option").nth(1).waitFor({ state: "attached" });
  }
  await book();
  await field("Available time").selectOption("09:00");
  await fill(person);
  await button("Request Appointment").click();
  await p.locator(".success").waitFor();
  await p.locator(".success dd").getByText("Red", { exact: true }).waitFor();
  await book();
  assert.ok(!(await p.locator("select").innerText()).includes("09:00"));
  console.log("Booking, confirmation and availability passed");
  await go("/admin/");
  await field("Preview role").selectOption("staff");
  await button("Enter Demo").click();
  await p
    .locator("article")
    .getByText(/Honda Fit · Red/)
    .waitFor();
  await button("Confirm").click();
  await p.getByText(/Confirmed ·/).waitFor();
  assert.equal(await button("Business settings").count(), 0);
  for (const tab of ["Invoices", "Reports", "Create invoice"])
    assert.equal(await button(tab).count(), 0);
  await p.locator("summary").click();
  await field("New date").fill(day(7));
  await field("New time").selectOption("12:00");
  await button("Save new appointment").click();
  await p.getByText(/Rescheduled ·/).waitFor();
  p.once("dialog", (dialog) => dialog.accept());
  await button("Cancel").click();
  await p.getByText(/Cancelled ·/).waitFor();
  await button("Quotations").click();
  await p.getByAltText("Photo 1").waitFor();
  await button("In progress").click();
  await p.getByText(/In progress ·/).waitFor();
  for (const tab of ["Messages", "Customers", "Vehicles"]) {
    await button(tab).click();
    await p.locator("h3").first().waitFor();
  }
  await button("Sign out").click();
  console.log("Advisor passed");
  await p.setViewportSize({ width: 1280, height: 890 });
  await button("Enter Demo").click();
  await button("Create invoice").click();
  assert.equal(await field("Customer name").inputValue(), person["Full name"]);
  assert.equal(await field("Description").inputValue(), "Routine Maintenance");
  assert.equal(await field("Registration number").inputValue(), "TEST 101");
  await field("Unit price (KES)").fill("1250.50");
  await button("Add item").click();
  await field("Description").nth(1).fill("Oil filter");
  await field("Quantity").nth(1).fill("2");
  await field("Unit price (KES)").nth(1).fill("499.75");
  await field("Discount (KES)").fill("250");
  await field("Tax rate (%)").fill("5");
  await p.getByText("KES 2,100.00", { exact: true }).waitFor();
  p.once("dialog", (d) => d.accept());
  await button("Generate invoice").click();
  await p.getByText("INV-00001", { exact: true }).waitFor();
  await p.emulateMedia({ media: "print" });
  assert.equal(await p.locator(".tabs").isVisible(), false);
  assert.equal(await p.locator(".document").isVisible(), true);
  if (!engine || engine === "chrome")
    assert.ok((await p.pdf({ format: "A4" })).length > 1000);
  await p.emulateMedia({ media: "screen" });
  p.once("dialog", (d) => d.accept());
  await button("Mark paid").click();
  await p.locator('.bill-status[data-status="Paid"]').waitFor();
  await button("All invoices").click();
  await button("New invoice").click();
  await p.setViewportSize({ width: 360, height: 840 });
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 360);
  await field("Customer name").fill("=1+1");
  await field("Description").fill("Alignment");
  await field("Unit price (KES)").fill("400");
  p.once("dialog", (d) => d.accept());
  await button("Generate invoice").click();
  await p.getByText("INV-00002", { exact: true }).waitFor();
  p.once("dialog", (d) => d.accept());
  await button("Void invoice").click();
  await p.locator('.bill-status[data-status="Void"]').waitFor();
  await button("Reports").click();
  await button("Generate report").click();
  await p.locator(".document").waitFor();
  assert.equal(
    await p
      .locator(".document strong")
      .allInnerTexts()
      .then((v) => v.join("|")),
    "KES 2,100.00|KES 2,100.00|KES 0.00",
  );
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 360);
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    button("Download CSV").click(),
  ]);
  const csv = await (
    await import("node:fs/promises")
  ).readFile(await download.path(), "utf8");
  assert.ok(
    csv.includes("INV-00001") &&
      csv.includes("2100.00") &&
      csv.includes("'=1+1"),
  );
  await field("From").fill("2099-01-01");
  await button("Generate report").click();
  await p.getByText("No matching records for this period.").waitFor();
  await field("From").fill("");
  for (const type of ["Appointments", "Quotations", "Services"]) {
    await field("Report type").selectOption(type);
    await button("Generate report").click();
    await p.locator(".document tbody tr").first().waitFor();
    assert.equal(await p.locator(".document tbody tr").count(), 1);
  }
  await p.setViewportSize({ width: 1280, height: 890 });
  await button("Invoices").click();
  await p.getByText("INV-00001", { exact: true }).click();
  await p.locator('.bill-status[data-status="Paid"]').waitFor();
  console.log(
    "Invoice creation, totals, print layout, status, reports, date filters and CSV passed",
  );
  await button("Business settings").click();
  await field("Phone").fill("+254 700 000 123");
  await field("WhatsApp with country code").fill("254700000000");
  await field("Business hours").fill("Sample hours");
  await button("Save settings").click();
  await p.getByRole("status").first().waitFor();
  await button("Services").click();
  assert.ok(await field(roadside).isChecked());
  await field("Engine Repairs").uncheck();
  await button("Save services").click();
  await p.getByText("Changes saved").waitFor();
  await button("Gallery").click();
  await field("Caption").fill("Test photo");
  await p.locator("input[name=photo]").setInputFiles("public/images/p1.webp");
  await button("Add image").click();
  await p.getByText("Changes saved").waitFor();
  await go("/");
  await p.getByAltText("Test photo").waitFor();
  assert.equal(
    await p.locator(".service").getByText("Engine Repairs").count(),
    0,
  );
  assert.ok(
    (await p.locator(".whatsapp").getAttribute("href")).includes(
      "254700000000",
    ),
  );
  await go(recoveryPath);
  const urgent = p.locator(".recovery-contact");
  assert.equal(
    await urgent.locator('a[href^="tel:"]').getAttribute("href"),
    "tel:+254700000123",
  );
  assert.ok(
    (await urgent.locator('a[href*="wa.me"]').getAttribute("href")).startsWith(
      "https://wa.me/254700000000?text=",
    ),
  );
  console.log(
    "Recovery detail, scheduled towing, quotes and configured contact links passed",
  );
  assert.deepEqual(errors, []);
  console.log("Admin changes persisted, no page errors");
} catch (e) {
  console.log(
    p.url(),
    (await p.locator("body").innerText()).slice(-950),
    errors,
  );
  throw e;
} finally {
  await b.close();
}
