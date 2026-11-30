import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { PNG } from "pngjs";
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const url = server.resolvedUrls.local[0] + "tests/fixtures/machined/";
  await page.goto(url);
  for (const size of [36, 144, 360]) {
    await page.evaluate(
      (n) => document.body.style.setProperty("--w", n + "px"),
      size,
    );
    await page.waitForFunction((n) => {
      const c = document.querySelector(".metal[data-oyn-active] canvas");
      return (
        c &&
        c.width >= n &&
        c.width < n * 1.5 &&
        document.querySelector(".wire[data-oyn-active] canvas")
      );
    }, size);
    const snap = async (s) => PNG.sync.read(await page.locator(s).screenshot());
    const wire = await snap(".wire");
    assert.equal(wire.width, size);
    let ink = 0;
    for (let i = 0; i < wire.data.length; i += 4) if (wire.data[i] < 200) ink++;
    assert.ok(
      ink > size * size * 0.025 && ink < size * size * 0.23,
      "Scaled cable must retain ink and negative space",
    );
    await page.mouse.move(1, 1);
    const a = await snap(".metal");
    await page.mouse.move(800, 400);
    const b = await snap(".metal");
    assert.notDeepEqual(
      a.data,
      b.data,
      "Pointer moves the light at every size",
    );
  }
  const floor = page.locator(".bed");
  const channel = async (x) => {
    const img = PNG.sync.read(await floor.screenshot());
    return img.data[(45 * img.width + x) * 4];
  };
  await page.mouse.move(10, 125);
  const leftWall = await channel(97),
    rightWall = await channel(102);
  await page.mouse.move(1200, 125);
  const leftLit = await channel(97),
    rightDark = await channel(102);
  assert.ok(
    leftLit > leftWall + 8 && rightWall > rightDark + 8,
    "Opposing drafted walls must exchange light: " +
      [leftWall, rightWall, leftLit, rightDark],
  );
  const tight = await channel(100);
  await page.evaluate(() => window.setGap(70, 10));
  assert.ok(
    (await channel(100)) > tight + 20,
    "Open space must admit more light",
  );
  await page.evaluate(() => window.setGap(8, 0));
  assert.ok(
    (await channel(100)) > tight + 20,
    "Coplanar blocks cannot shadow the receiver",
  );
  const fallback = await browser.newPage();
  await fallback.addInitScript(() =>
    Object.defineProperty(navigator, "gpu", { value: undefined }),
  );
  await fallback.goto(url);
  await fallback.waitForLoadState("networkidle");
  assert.equal(await fallback.locator("canvas").count(), 0);
  assert.equal(
    await fallback
      .locator(".metal")
      .evaluate((n) => getComputedStyle(n).backgroundColor),
    "rgb(221, 221, 221)",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: pointer lighting and tube coverage at three sizes, native fallback.",
  );
} finally {
  await browser.close();
  await server.close();
}
