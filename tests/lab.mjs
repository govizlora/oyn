import assert from "node:assert/strict";
import { createServer } from "vite";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const server = await createServer({ root: "apps/lab", server: { port: 5198, strictPort: false } });
let browser;
try {
  await server.listen();
  const [url] = server.resolvedUrls.local;
  browser = await chromium.launch({ headless: true, channel: "chrome" });
  const lab = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await lab.goto(url);
  for (const [scheme, expected] of [["dark", "rgb(10, 10, 10)"], ["light", "rgb(239, 239, 239)"]]) {
    await lab.emulateMedia({ colorScheme: scheme });
    assert.equal(await lab.evaluate(() => getComputedStyle(document.documentElement).backgroundColor), expected);
  }
  const board = lab.getByRole("region", { name: "Surface samples" });
  assert.equal(await board.evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
  const tuning = lab.getByRole("complementary", { name: "Surface tuning" });
  const surfacePalette = lab.getByRole("group", { name: "Surface", exact: true });
  await surfacePalette.getByRole("button", { name: "White" }).click();
  const defaults = JSON.parse(await readFile(new URL("../registry/ceramic/button-defaults.json", import.meta.url), "utf8"));
  assert.equal(await lab.getByLabel("Custom surface color").inputValue(), defaults.colors.white);
  for (const width of [390, 1920, 1440]) {
    await lab.setViewportSize({ width, height: 900 });
    const samples = await board.getByRole("button").evaluateAll(pieces => pieces.map(piece => {
      const { width, height } = piece.getBoundingClientRect();
      return { width, height, label: piece.textContent.trim(), radius: getComputedStyle(piece).borderRadius };
    }));
    assert.ok(samples.filter(piece => !piece.label).every(piece => piece.radius === "16px"));
    assert.ok(samples.every(({ width, height }) => width <= 640 && height <= 152));
    assert.ok(new Set(samples.filter(piece => piece.label === "Press").map(piece => piece.width)).size >= 3,
      `Press buttons have at least three widths at ${width}px`);
    const preview = await board.boundingBox();
    const panel = await tuning.boundingBox();
    assert.ok(panel && preview);
    if (width === 390) {
      assert.ok(panel.y >= preview.y + preview.height);
    } else {
      assert.ok(panel.x >= preview.x + preview.width);
      assert.ok(Math.abs(preview.y + preview.height - 900) <= 1);
    }
  }
  assert.deepEqual(await tuning.locator("summary").allTextContents(), ["Shared light sources", "Shared ceramic material", "Raised · positive elevation", "Recessed · negative elevation", "Button behavior"]);
  const recess = tuning.locator("details").filter({ has: lab.getByText("Recessed · negative elevation", { exact: true }) });
  await recess.locator("summary").click();
  for (const name of ["Key light shadow", "Edge light shadow", "Ambient occlusion"]) {
    const control = recess.getByRole("spinbutton", { name, exact: true });
    await control.fill("0.35");
    await control.press("Enter");
    assert.equal(await recess.getByRole("slider", { name, exact: true }).inputValue(), "0.35");
  }
  await tuning.getByText("Button behavior", { exact: true }).click();
  await tuning.getByText("Shared ceramic material", { exact: true }).click();
  for (const [name, color] of [["White", "#d6e0cf"], ["Black", "#20282d"]]) {
    await surfacePalette.getByRole("button", { name }).click();
    await tuning.getByLabel(name + " surface", { exact: true }).fill(color);
    assert.equal(await lab.getByLabel("Custom surface color").inputValue(), color);
  }
  const blackHex = tuning.getByRole("textbox", { name: "Black surface HEX" });
  await blackHex.fill("3aF");
  await blackHex.press("Enter");
  assert.equal(await blackHex.inputValue(), "#33aaff");
  assert.equal(await lab.getByLabel("Custom surface color").inputValue(), "#33aaff");
  await blackHex.fill("#xx");
  await blackHex.press("Enter");
  assert.equal(await blackHex.getAttribute("aria-invalid"), "true");
  assert.equal(await tuning.getByLabel("Black surface", { exact: true }).inputValue(), "#33aaff");
  const pressInput = lab.getByRole("spinbutton", { name: "Press travel (px)", exact: true });
  await pressInput.fill("6.375");
  await pressInput.press("Enter");
  assert.equal(await lab.getByRole("slider", { name: "Press travel (px)", exact: true }).inputValue(), "6.375");
  const hoverHeight = Number(await lab.getByRole("spinbutton", { name: "Resting elevation (px)", exact: true }).inputValue())
    + Number(await lab.getByRole("spinbutton", { name: "Hover and focus offset (px)", exact: true }).inputValue());
  const labButton = lab.getByRole("button", { name: "Press", exact: true }).first();
  await labButton.locator("canvas").waitFor();
  await labButton.hover();
  const tapHeights = await labButton.evaluate(async button => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    await frame();
    const heights = [];
    const write = GPUQueue.prototype.writeBuffer;
    GPUQueue.prototype.writeBuffer = function(buffer, offset, data, ...args) {
      if (buffer.size === 128) heights.push(data[1]);
      return write.call(this, buffer, offset, data, ...args);
    };
    try {
      for (const type of ["pointerdown", "pointerup"]) {
        button.dispatchEvent(new PointerEvent(type, {
          bubbles: true, isPrimary: true, pointerType: "mouse", pointerId: 1,
          buttons: type === "pointerdown" ? 1 : 0,
        }));
      }
      await frame();
      await frame();
      return heights;
    } finally {
      GPUQueue.prototype.writeBuffer = write;
    }
  });
  assert.deepEqual(tapHeights, [hoverHeight - 6.375, hoverHeight], "A same-frame tap subtracts the exact press distance once and restores hover");

  const sampleRects = () => board.getByRole("button").evaluateAll(buttons => buttons.map(button => {
    const { x, y, width, height } = button.getBoundingClientRect();
    return [x, y, width, height];
  }));
  const currentRects = await sampleRects();
  await lab.getByRole("link", { name: "Legacy Lab" }).click();
  await lab.getByRole("heading", { name: "Legacy Lab" }).waitFor();
  await labButton.locator("canvas").waitFor();
  assert.deepEqual(await sampleRects(), currentRects);
  assert.deepEqual(await tuning.locator("summary").allTextContents(), ["Button behavior", "Ceramic Legacy"]);
  await tuning.getByText("Button behavior", { exact: true }).click();
  assert.equal(await tuning.getByRole("spinbutton", { name: "Halo reach (px)", includeHidden: true }).inputValue(), String(
    JSON.parse(await readFile(new URL("../apps/lab/ceramic-legacy/ceramic/defaults.json", import.meta.url), "utf8")).pointerGlowRadius
  ));
  assert.equal(await tuning.getByLabel("Diffuser radius (× lamp radius)", { exact: true }).count(), 0);
  const legacyDefaults = JSON.parse(await readFile(new URL("../apps/lab/ceramic-legacy/button-defaults.json", import.meta.url), "utf8"));
  assert.equal(await pressInput.inputValue(), String(legacyDefaults.behavior.press));
  await pressInput.fill("7.25");
  await pressInput.press("Enter");
  await lab.getByRole("link", { name: "Surface Lab" }).click();
  await tuning.getByText("Button behavior", { exact: true }).click();
  assert.equal(await pressInput.inputValue(), "6.375");
  assert.equal(await lab.getByLabel("Custom surface color").inputValue(), "#33aaff");
  await lab.getByRole("link", { name: "Legacy Lab" }).click();
  await tuning.getByText("Button behavior", { exact: true }).click();
  assert.equal(await pressInput.inputValue(), "7.25");
  console.log("PASS: Lab previews, tuning and separate Legacy defaults.");
} finally {
  await browser?.close();
  await server.close();
}
