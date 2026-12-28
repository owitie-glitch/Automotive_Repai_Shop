import assert from "node:assert/strict";
import { chromium } from "playwright";

// Run against a workshop with the original catalogue enabled. No form is sent.
const site = process.env.TEST_URL || "http://localhost:3100";
const systems = [
  ["Engine", "engine-repairs"],
  ["Transmission", "transmission-repairs"],
  ["Brakes", "brakes-and-suspension"],
  ["Suspension", "brakes-and-suspension"],
  ["Electrical systems", "electrical-and-ac"],
  ["Wheels", "wheel-alignment"],
  ["Bodywork & Paint", "bodywork-and-painting"],
  ["Interior Repair & Modification", "interior-repair-modification"],
];
const browser = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [
      ["/", 1280],
      ["/services/", 375],
    ].map(async ([route, width]) => {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        hasTouch: width < 600,
        reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const response = await page.goto(site + route, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      assert.equal(response.status(), 200);
      const initial = (await response.text())
        .split('id="vehicle-explorer"')[1]
        ?.split("</section>")[0];
      assert.match(initial, /href="\/book\/\?service=engine-repairs"/);
      const section = page.locator("#vehicle-explorer");
      await section.scrollIntoViewIfNeeded();
      await section.locator(".vehicle img").evaluate((img) => img.decode());
      await page.locator("#services .service").first().waitFor();
      await page.waitForLoadState("load");
      const info = section.locator(".systemdesc");
      for (const kind of [".hot", ".systems button"]) {
        for (const [index, [name, slug]] of systems.entries()) {
          const control = section.locator(kind).nth(index);
          if (width < 600) await control.tap();
          else await control.click();
          await section
            .locator(
              '.hot[aria-pressed="true"][aria-label="Explore ' + name + '"]',
            )
            .waitFor({ timeout: 4000 });
          assert.equal(
            await section
              .locator('.systems button[aria-pressed="true"]')
              .textContent(),
            name,
          );
          assert.equal(await info.locator(".tag").textContent(), name);
          assert.ok((await info.locator("p").textContent()).trim());
          assert.equal(
            await info.locator("a:has(h3)").getAttribute("href"),
            "/services/" + slug + "/",
          );
          assert.equal(
            await info.locator("a.btn").getAttribute("href"),
            "/book/?service=" + slug,
          );
        }
      }
      assert.equal(
        await info.locator("h3").textContent(),
        "Interior Repair & Modification",
      );
      await info.locator("a:has(h3)").click();
      await page.waitForURL(site + "/services/interior-repair-modification/");
      await page
        .locator('main img[src="/images/s9.webp"]')
        .evaluate((img) => img.decode());
      await page
        .locator('main a[href="/quote/?service=interior-repair-modification"]')
        .click();
      await page
        .getByRole("button", { name: "Request Quotation", exact: true })
        .waitFor();
      const service = page.getByRole("combobox", {
        name: "Service",
        exact: true,
      });
      assert.equal(
        await service.inputValue(),
        "Interior Repair & Modification",
      );
      await page.goto(site + route, {
        waitUntil: "networkidle",
        timeout: 45000,
      });
      await section
        .getByRole("button", {
          name: "Interior Repair & Modification",
          exact: true,
        })
        .click();
      await info.locator("a.btn").click();
      await page.waitForURL(
        site + "/book/?service=interior-repair-modification",
        {
          waitUntil: "domcontentloaded",
        },
      );
      // Wait until the form has loaded its settings and bound the input handlers.
      await page
        .getByRole("button", { name: "Continue", exact: true })
        .waitFor();
      for (const [key, value] of Object.entries({
        "Vehicle make": "Honda",
        "Vehicle model": "Fit",
        "Manufacturing year": "2019",
        "Registration number": "TEST",
        "Mileage (km)": "10000",
      }))
        await page.getByLabel(key, { exact: true }).fill(value);
      await page.getByRole("button", { name: "Continue", exact: true }).click();
      await page.waitForFunction(() =>
        Array.from(document.querySelectorAll("select")).some(
          (field) => field.value === "Interior Repair & Modification",
        ),
      );
      assert.deepEqual(errors, []);
      console.log(
        route,
        width,
        "initial details, eight hotspots, eight buttons and interior booking and quotation selection passed",
      );
    }),
  );
} finally {
  await browser.close();
}
