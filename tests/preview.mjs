import assert from "node:assert/strict";
import { chromium } from "playwright";

const site = process.env.TEST_URL || "http://127.0.0.1:3322";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ reducedMotion: "reduce" });
page.setDefaultTimeout(12000);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text().slice(0, 150));
});
await page.route("**/*", async (route) => {
  const request = route.request();
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method())) {
    errors.push("Unexpected submission from preview");
    return route.abort();
  }
  return route.continue();
});
const button = (name) => page.getByRole("button", { name, exact: true });
const field = (name) => page.getByLabel(name, { exact: true });
const contact = async (root) => {
  await root.getByLabel("Full name").fill("Preview Test");
  await root.getByLabel("Phone number").fill("+10000000000");
  await root.getByLabel("Email address").fill("preview@example.com");
};
const car = async () => {
  for (const [key, text] of Object.entries({
    "Vehicle make": "Honda",
    "Vehicle model": "Fit",
    "Manufacturing year": "2019",
    "Registration number": "TEST",
    "Mileage (km)": "34000",
  }))
    await field(key).fill(text);
};
const service = async () => {
  await page
    .getByRole("combobox", { name: "Service", exact: true })
    .selectOption("Other / Not sure");
  await field("Problem description").fill("Preview check");
};
const go = async (path) => {
  const result = await page.goto(site + path, { waitUntil: "networkidle" });
  assert.equal(result.status(), 200);
  const headers = result.headers();
  assert.equal(headers["x-frame-options"], "DENY");
  assert.equal(headers["x-content-type-options"], "nosniff");
  assert.match(headers["x-robots-tag"], /noindex/);
  assert.match(headers["content-security-policy"], /form-action 'none'/);
  assert.match(headers["cache-control"], /no-store/);
  const nonce = headers["content-security-policy"].match(/'nonce-([^']+)'/)[1];
  assert.equal(
    await page
      .locator("script[nonce]")
      .first()
      .evaluate((el) => el.nonce),
    nonce,
  );
  assert.deepEqual(errors, []);
  return nonce;
};
try {
  const nonce = await go("/");
  assert.notEqual(await go("/"), nonce);
  await go("/admin/");
  await page.getByText("Staff sign-in is paused").waitFor();
  assert.equal(await page.locator("input").count(), 0);
  const disabled = await page.request.post(site + "/api/intake/", {
    headers: { Origin: site },
    data: {},
  });
  assert.equal(disabled.status(), 403);
  console.log("Headers, nonce rotation, admin lock and disabled API passed");
  await page.setViewportSize({ width: 390, height: 844 });
  await go("/book/");
  await car();
  await button("Continue").click();
  await service();
  await button("Continue").click();
  const date = new Date(Date.now() + 7 * 86400000);
  if (!date.getUTCDay()) date.setUTCDate(date.getUTCDate() + 1);
  await field("Preferred date").fill(date.toISOString().slice(0, 10));
  await page
    .getByRole("combobox", { name: "Available time", exact: true })
    .selectOption({ index: 1 });
  await contact(page);
  await button("Preview Request").click();
  await page.locator(".success").waitFor();
  await go("/quote/");
  await car();
  await service();
  await contact(page);
  await button("Preview Request").click();
  await page.locator(".success").waitFor();
  await page.setViewportSize({ width: 1280, height: 900 });
  await go("/contact/");
  await button("Book a Call").click();
  const dialog = page.getByRole("dialog");
  await contact(dialog);
  await button("Preview callback").click();
  await dialog.getByText("Callback preview").waitFor();
  await button("Done").click();
  await contact(page);
  await page.locator("textarea:visible").fill("Preview check");
  await button("Preview Request").click();
  await page.locator(".success").waitFor();
  await go("/services/road-recovery-towing/");
  assert.deepEqual(
    await page.evaluate(async () => [
      localStorage.length,
      sessionStorage.length,
      (await indexedDB.databases()).length,
    ]),
    [0, 0, 0],
  );
  assert.deepEqual(errors, []);
  console.log(
    "Booking, quote, callback and contact previews passed without storage or submissions",
  );
} finally {
  await browser.close();
}
