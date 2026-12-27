import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
const browser =
  process.env.BROWSER === "webkit"
    ? await webkit.launch()
    : process.env.BROWSER === "firefox"
      ? await firefox.launch()
      : await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ reducedMotion: "reduce" });
const site = process.env.TEST_URL || "http://localhost:3100";
p.setDefaultTimeout(8000);
const go = async (route) => p.goto(site + route, { waitUntil: "networkidle" });
const btn = (name) => p.getByRole("button", { name, exact: true });
const dialog = p.getByRole("dialog", { name: "Book a Call" });
const issues = [];
p.on("pageerror", (e) => issues.push(e.message));
try {
  for (const [index, route] of [
    "/services/road-recovery-towing/",
    "/contact/",
    "/",
  ].entries()) {
    await p.setViewportSize({ width: [360, 768, 1440][index], height: 780 });
    await go(route);
    await btn("Book a Call").click();
    await dialog.waitFor();
    assert.ok(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth));
    if (index === 2) {
      await p.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      break;
    }
    await dialog.getByLabel("Full name").fill("Test Caller " + index);
    const phone = dialog.getByLabel("Phone number");
    await phone.fill("abc");
    assert.equal(await phone.evaluate((el) => el.checkValidity()), false);
    await phone.fill("+254 700 000 123");
    await dialog.getByLabel("Email address").fill("test@example.com");
    if (index === 0) {
      const day = new Date(Date.now() + 5 * 86400000);
      if (!day.getUTCDay()) day.setUTCDate(day.getUTCDate() + 1);
      await dialog
        .getByLabel("Preferred date", { exact: false })
        .fill(day.toISOString().slice(0, 10));
      await dialog.getByRole("combobox").selectOption("10:30");
    }
    await btn("Request callback").click();
    await dialog.getByText("Demo callback saved").waitFor();
    await btn("Done").click();
    await dialog.waitFor({ state: "hidden" });
  }
  await go("/admin/");
  await btn("Enter Demo").click();
  await btn("Messages").click();
  const roadside = p
    .locator("article")
    .filter({ hasText: "Road recovery and towing" });
  await roadside.getByText(/10:30/).waitFor();
  assert.equal(await roadside.locator('a[href^="tel:"]').count(), 1);
  await p.getByText(/Preferred time: Next available/).waitFor();
  await roadside.getByRole("button", { name: "In progress" }).click();
  await roadside.getByText(/In progress ·/).waitFor();
  assert.deepEqual(issues, []);
  console.log(
    "Callback forms, dates, validation, dashboard and mobile layout passed",
  );
} finally {
  await browser.close();
}
