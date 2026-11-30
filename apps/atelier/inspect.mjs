import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const path = (name) =>
  fileURLToPath(
    new URL("./studies/porcelain/" + name + ".png", import.meta.url),
  );
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 840 },
    permissions: ["microphone"],
  });
  const p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await p.goto("http://127.0.0.1:4179/apps/atelier/");
  await p.waitForFunction(
    () => document.querySelectorAll("[data-oyn-active]").length === 15,
  );
  const range = p.getByRole("slider", {name:"Playback position"}),
    loop = p.getByRole("switch");
  const seek = (a) =>
    range.evaluate((el, a) => {
      el.value = a;
      el.dispatchEvent(new Event("input"));
    }, String(a));
  for (const a of [0, 60, 150]) {
    await seek(a);
    await p.waitForTimeout(250);
    await p.screenshot({ path: path("ui-" + a) });
  }
  await seek(0);
  const cap = p.getByRole("button", { name: "Take 2" });
  const travel = (depth) => p.waitForFunction(
    (depth) => parseFloat(getComputedStyle(document.querySelector(".cue:nth-of-type(2)")).getPropertyValue("--travel")) === depth,
    depth,
  );
  await cap.hover();
  await travel(4);
  await p.mouse.down();
  await travel(13);
  await p.screenshot({ path: path("press-held") });
  await p.mouse.up();
  await travel(4);
  await p.mouse.move(0, 0);
  await travel(0);
  await loop.click();
  assert.equal(await loop.isChecked(), false);
  const box = await loop.boundingBox();
  await p.mouse.move(box.x + 4, box.y + box.height / 2);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width - 1, box.y + box.height / 2, {
    steps: 6,
  });
  await p.mouse.up();
  assert(await loop.isChecked());
  await p.getByRole("button", { name: "Take 3" }).click();
  assert.equal(await p.locator("#take").innerText(), "TAKE 03");
  await p.getByRole("button", { name: "Play", exact: true }).click();
  await p.waitForFunction(
    () => +document.querySelector("input[type=range]").value > 1,
  );
  await seek(355);
  await p.waitForFunction(() => {
    const a = +document.querySelector("input[type=range]").value;
    return a > 0 && a < 60;
  });
  await p.getByRole("button", { name: "Stop" }).click();
  assert.equal(await range.inputValue(), "0");
  const rec = p.getByRole("button", { name: "Record", exact: true });
  await rec.click();
  await p.waitForFunction(
    () =>
      document.querySelector(".rec").getAttribute("aria-pressed") === "true",
  );
  await p.waitForFunction(() => {
    const bars = [...document.querySelectorAll(".wave i")];
    return +document.querySelector(".bearing input").value > 15 &&
      bars.some(b => parseFloat(b.style.height) > 4) &&
      bars.at(-1).style.height === "0%" &&
      document.querySelector("#elapsed").textContent !== "0:00.0";
  });
  const livePosition = Number(await range.inputValue());
  await p.waitForFunction(f => +document.querySelector(".bearing input").value > f+5, livePosition);
  if (process.env.REC_PREVIEW) await p.locator(".display").screenshot({path:process.env.REC_PREVIEW});
  await p.getByRole("button", { name: "Stop" }).click();
  await p.waitForFunction(
    () => document.querySelector("#take").textContent === "TAKE 03",
  );
  await p.getByRole("button", { name: "Play", exact: true }).click();
  await p.waitForFunction(
    () => +document.querySelector("input[type=range]").value > 1,
  );
  await p.getByRole("button", { name: "Stop" }).click();
  await p.getByRole("button", { name: "Take 2" }).click();
  await p.mouse.move(0, 0);
  await p.setViewportSize({ width: 390, height: 600 });
  await p.waitForTimeout(300);
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await p.screenshot({ path: path("phone") });
  await p.setViewportSize({ width: 1440, height: 840 });
  await p.goto("http://127.0.0.1:4179/apps/atelier/?view=shoulder");
  await p.waitForFunction(
    () => document.querySelectorAll("[data-oyn-active]").length === 15,
  );
  await p.waitForTimeout(250);
  await p.screenshot({ path: path("shoulder") });
  assert.deepEqual(errors, []);
  const fb = await ctx.newPage();
  await fb.addInitScript(() =>
    Object.defineProperty(navigator, "gpu", { value: undefined }),
  );
  await fb.goto(p.url());
  await fb.getByRole("button", { name: "Take 1" }).click();
  assert.equal(await fb.locator("#take").innerText(), "TAKE 01");
  console.log(
    "Atelier: 15 GPU surfaces; desktop, phone, seek, loop, microphone capture, playback and CSS fallback passed.",
  );
} finally {
  await browser.close();
}
