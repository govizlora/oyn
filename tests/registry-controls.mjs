import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(
    new URL(
      "tests/fixtures/registry-controls.html",
      server.resolvedUrls.local[0],
    ).href,
  );
  const canvas = page.locator("#composed[data-oyn-active] canvas");
  await canvas.waitFor();
  await page.evaluate(() => {
    window.firstCanvas = document.querySelector("#composed canvas");
    fixture.render("Second");
  });
  await page.getByRole("button", { name: "Second" }).waitFor();
  await canvas.waitFor();
  assert.deepEqual(
    await page.evaluate(() => [
      document.querySelectorAll("#composed canvas").length,
      document.querySelector("#composed canvas") === firstCanvas,
      fixture.attached,
    ]),
    [1, true, 1],
    "A composed trigger keeps one canvas and one attached ref on rerender",
  );
  const indicator = page.locator("[data-oyn-nav-indicator]");
  const selected = page.getByRole("link", { name: "First page" });
  assert.equal(
    (await indicator.boundingBox()).height,
    (await selected.boundingBox()).height,
    "The indicator takes its height from the navigation row even with Button CSS loaded",
  );
  const next = page.getByRole("link", { name: "Next page" });
  await next.locator("canvas").waitFor();
  await selected.focus();
  await page.keyboard.press("Tab");
  assert.ok(
    await next.evaluate(
      (link) =>
        link.matches(":focus-visible") &&
        getComputedStyle(link).outlineStyle !== "none",
    ),
    "Material enhancement keeps the navigation link's keyboard focus visible",
  );
  await page.evaluate(() => fixture.unmount());
  assert.equal(
    await page.evaluate(() => fixture.attached),
    0,
    "React 19 ref cleanup reaches the caller",
  );

  assert.deepEqual(errors, []);
  console.log(
    "PASS: composed button binding, ref cleanup and navigation focus.",
  );
} finally {
  await browser?.close();
  await server.close();
}
