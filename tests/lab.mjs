import assert from "node:assert/strict";
import { createServer } from "vite";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { createCeramicMaterial } from "../packages/materials/dist/ceramic/index.js";

if (!existsSync(new URL("../apps/lab/package.json", import.meta.url))) {
  console.log("Skipping Surface Lab checks (local app is absent).");
  process.exit(0);
}

const server = await createServer({ root: "apps/lab", server: { port: 5198, strictPort: false } });
let browser;
try {
  await server.listen();
  const [url] = server.resolvedUrls.local;
  browser = await chromium.launch({ headless: true, channel: "chrome" });
  const lab = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const { background: savedColor } = JSON.parse(await readFile(new URL("../apps/lab/page-defaults.json", import.meta.url), "utf8"));
  const expectedColor = scheme => savedColor[scheme] ?? (scheme === "light" ? "#efefef" : "#0a0a0a");
  const waitForBackground = async color => {
    await lab.waitForFunction(expected => {
      const probe = document.createElement("span");
      probe.style.backgroundColor = expected;
      document.body.append(probe);
      const match = getComputedStyle(document.documentElement).backgroundColor === getComputedStyle(probe).backgroundColor;
      probe.remove();
      return match;
    }, color);
  };
  await lab.goto(url);
  for (const scheme of ["dark", "light"]) {
    await lab.emulateMedia({ colorScheme: scheme });
    await waitForBackground(expectedColor(scheme));
  }
  const background = lab.getByRole("textbox", { name: "Page background HEX" });
  await background.fill("abc");
  await background.press("Enter");
  await lab.getByRole("tab", { name: "Dark" }).click();
  await waitForBackground(expectedColor("dark"));
  await background.fill("123");
  await background.press("Enter");
  await lab.reload();
  await waitForBackground("#112233");
  await lab.getByRole("tab", { name: "Light" }).click();
  await waitForBackground("#aabbcc");
  assert.equal(await background.inputValue(), "#aabbcc");
  await lab.getByRole("button", { name: "Reset Lab" }).click();
  await waitForBackground(expectedColor("light"));
  const board = lab.getByRole("region", { name: "Surface samples" });
  assert.equal(await board.evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
  const icons = board.getByRole("group", { name: "Round icon buttons" }).getByRole("button");
  const diameters = await icons.evaluateAll(buttons => buttons.map(button => {
    const { width, height } = button.getBoundingClientRect();
    return width === height && parseFloat(getComputedStyle(button).borderRadius) >= width / 2 ? width : 0;
  }));
  assert.deepEqual(diameters, [24, 28, 32, 36]);
  await icons.last().click();
  await lab.getByRole("img", { name: /Horizontal center section of Star · icon-lg/ }).waitFor();
  const tuning = lab.getByRole("complementary", { name: "Surface tuning" });
  const cards = board.getByRole("article");
  assert.equal(await cards.count(), 2);
  const quantity = cards.first();
  await quantity.locator(":scope > [data-oyn-layer] canvas").waitFor();
  assert.equal(await quantity.getByRole("button").count(), 2);
  await quantity.getByRole("button", { name: "Increase quantity" }).click();
  assert.equal(await quantity.locator("output").textContent(), "2");
  assert.equal(await cards.last().locator("output").textContent(), "1");
  await quantity.getByRole("button", { name: "Decrease quantity" }).click();
  assert.equal(await quantity.locator("output").textContent(), "1");
  const surfacePalette = lab.getByRole("group", { name: "Surface", exact: true });
  await surfacePalette.getByRole("button", { name: "White" }).click();
  const material = JSON.parse(await readFile(new URL("../packages/materials/src/ceramic/defaults.json", import.meta.url), "utf8"));
  const { variants: overrides, defaults: heights } = JSON.parse(await readFile(new URL("../registry/ceramic/button-overrides.json", import.meta.url), "utf8"));
  assert.equal(await lab.getByLabel("Custom surface color").inputValue(), await lab.evaluate(() => {
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--oyn-ceramic-white").trim();
    return ctx.fillStyle;
  }));
  for (const width of [390, 1920, 1440]) {
    await lab.setViewportSize({ width, height: 900 });
    const samples = await board.getByRole("button").evaluateAll(pieces => pieces.map(piece => {
      const { width, height } = piece.getBoundingClientRect();
      return { width, height, card: piece.classList.contains("lab-card"), label: piece.textContent.trim(), radius: getComputedStyle(piece).borderRadius };
    }));
    assert.ok(samples.filter(piece => piece.card).every(piece => piece.radius === "16px"));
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
  assert.deepEqual(await tuning.locator("summary").allTextContents(), ["Surface colors", "Lighting", "Raised surfaces", "Recessed surfaces", "Button heights"]);
  assert.equal(await tuning.locator("details[open]").count(), 0);
  const sliders = tuning.getByRole("slider", { includeHidden: true });
  assert.equal(await sliders.count(), Object.keys(material).filter(key => key !== "elevation").length + Object.keys(heights).length);
  const raisedSection = tuning.locator("details").filter({ has: lab.getByText("Raised surfaces", { exact: true }) });
  const recess = tuning.locator("details").filter({ has: lab.getByText("Recessed surfaces", { exact: true }) });
  await raisedSection.locator("summary").click();
  const shading = { name: "Directional shading", exact: true };
  const raisedInput = raisedSection.getByRole("spinbutton", shading);
  assert.equal(Number(await raisedInput.inputValue()), material.raisedDirectionalShading);
  await raisedInput.fill("0.25");
  await raisedInput.press("Enter");
  await recess.locator("summary").click();
  const recessedInput = recess.getByRole("spinbutton", shading);
  assert.equal(Number(await recessedInput.inputValue()), material.recessedDirectionalShading);
  await recessedInput.fill("2.5");
  await recessedInput.press("Enter");
  assert.equal(await raisedSection.getByRole("slider", shading).inputValue(), "0.25");
  assert.equal(await recess.getByRole("slider", shading).inputValue(), "2.5");
  await tuning.getByText("Button heights", { exact: true }).click();
  const resting = tuning.getByRole("spinbutton", { name: "Resting elevation (px)", exact: true });
  const initialHeight = await resting.inputValue();
  for (const height of ["-15", "16", "24", initialHeight]) {
    await resting.fill(height);
    await resting.press("Enter");
    const fresh = createCeramicMaterial({
      ...material, elevation: Number(height), maxElevation: Math.max(0, material.elevation),
    });
    for (const card of await cards.all()) {
      const { width, height: cardHeight } = await card.boundingBox();
      const expected = fresh.measurePadding(width, cardHeight);
      const canvas = card.locator(":scope > [data-oyn-layer] canvas");
      await lab.waitForFunction(([c, pad]) =>
        -parseFloat(c.style.top) === pad.y && -parseFloat(c.style.left) === pad.x,
        [await canvas.elementHandle(), expected]);
    }
  }
  await tuning.getByText("Surface colors", { exact: true }).click();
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
  const pressInput = lab.getByRole("spinbutton", { name: "Pressed height (px)", exact: true });
  await pressInput.fill("6.375");
  assert.equal(await lab.getByRole("slider", { name: "Pressed height (px)", exact: true }).inputValue(), "6.375");
  await pressInput.press("Enter");
  const hoverHeight = Number(await lab.getByRole("spinbutton", { name: "Hover height (px)", exact: true }).inputValue());
  const labButton = lab.getByRole("button", { name: "Press", exact: true }).first();
  await labButton.locator("canvas").waitFor();
  await labButton.hover();
  const facePixels = () => labButton.evaluate(async button => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return button.querySelector("canvas").toDataURL();
  });
  const raised = await facePixels();
  for (const click of ["first focus", "repeat"]) {
    await lab.mouse.down();
    assert.ok(await facePixels() !== raised, `Pressed height remains visible during ${click}`);
    await lab.mouse.up();
    assert.ok(await facePixels() === raised, "Release returns to hover");
  }
  const tapHeights = (button, settleMs = 0) => button.evaluate(async (button, settleMs) => {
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
      if (settleMs) await new Promise(resolve => setTimeout(resolve, settleMs));
      return heights;
    } finally {
      GPUQueue.prototype.writeBuffer = write;
    }
  }, settleMs);
  assert.deepEqual(await tapHeights(labButton), [6.375, hoverHeight], "A same-frame tap uses the fixed pressed height and restores hover");

  const ghost = board.getByRole("button", { name: "Ghost", exact: true }).first();
  const surfaceColor = button => button.evaluate(el => getComputedStyle(el).getPropertyValue("--oyn-surface-color").trim());
  await ghost.hover();
  await lab.mouse.down();
  assert.equal(await surfaceColor(ghost), "rgba(0, 0, 0, 0)");
  await lab.mouse.up();
  assert.deepEqual(await tapHeights(ghost), [6.375, hoverHeight],
    "Ghost uses the same pressed height");

  const pressTime = tuning.getByRole("spinbutton", { name: "Press and release time (ms)" });
  await pressTime.fill("100");
  await pressTime.press("Enter");
  await lab.emulateMedia({ reducedMotion: "no-preference" });
  await labButton.hover();
  await lab.waitForTimeout(300);
  const animatedTap = await tapHeights(labButton, 400);
  const bottom = animatedTap.indexOf(6.375);
  const between = value => value > 6.375 && value < hoverHeight;
  assert.ok(bottom > 0 && animatedTap.slice(0, bottom).some(between), "Press eases to its target");
  assert.ok(animatedTap.slice(bottom + 1).some(between), "Release eases back from the pressed height");
  assert.equal(animatedTap.at(-1), hoverHeight);
  await lab.emulateMedia({ reducedMotion: "reduce" });

  await lab.getByRole("link", { name: "SC Check" }).click();
  await lab.getByRole("heading", { name: "SC Check" }).waitFor();
  await lab.getByRole("link", { name: "Surface Lab" }).click();
  await tuning.getByText("Button heights", { exact: true }).click();
  assert.equal(await pressInput.inputValue(), "6.375");
  assert.equal(await lab.getByLabel("Custom surface color").inputValue(), "#33aaff");
  await lab.getByRole("link", { name: "Component Lab" }).click();
  const shades = lab.getByRole("combobox", { name: "Background shade" });
  await shades.selectOption({ label: "Neutral 300" });
  await waitForBackground("var(--oyn-neutral-300)");
  await lab.getByRole("tab", { name: "Dark" }).click();
  await waitForBackground(expectedColor("dark"));
  const ghostPreview = lab.getByRole("button", { name: "Ghost", exact: true });
  assert.equal(await surfaceColor(ghostPreview), "rgba(0, 0, 0, 0)");
  await lab.getByRole("tab", { name: "Light" }).click();
  await waitForBackground("var(--oyn-neutral-300)");
  assert.equal(await surfaceColor(ghostPreview), "rgba(0, 0, 0, 0)");
  const previews = lab.getByRole("region", { name: "Button previews" });
  const variant = lab.getByLabel("Variant", { exact: true });
  const travel = lab.getByRole("spinbutton", { name: "Pressed height (px)" });
  await previews.getByRole("button", { name: "Primary" }).waitFor();
  assert.equal(await previews.getByRole("button").count(), 4);
  const primaryTravel = await travel.inputValue();
  const inherited = label => lab.getByRole("checkbox", { name: "Use default for " + label, exact: true });
  const shadow = lab.getByRole("spinbutton", { name: "Cast shadow opacity" });
  const defaultShadow = inherited("Cast shadow opacity");
  await defaultShadow.check();
  assert.equal(await shadow.isDisabled(), true);
  assert.equal(await lab.getByRole("slider", { name: "Cast shadow opacity" }).isDisabled(), true);
  assert.equal(Number(await shadow.inputValue()), material.shadowStrength);
  await defaultShadow.uncheck();
  await shadow.fill("0");
  const payloads = [];
  await lab.route("**/api/button-defaults/?variant=primary", async route => {
    payloads.push(route.request().postDataJSON());
    await route.fulfill({ status: 204 });
  });
  const save = lab.getByRole("button", { name: "Save as defaults" });
  async function saveOverrides() {
    const response = lab.waitForResponse(r => r.url().endsWith("?variant=primary"));
    await save.click();
    await response;
    return payloads.at(-1);
  }
  assert.equal((await saveOverrides()).shadowStrength, 0);
  await defaultShadow.check();
  assert.equal(Object.hasOwn(await saveOverrides(), "shadowStrength"), false);
  await inherited("Pressed height (px)").uncheck();
  await travel.fill("15.75");
  await previews.getByRole("button", { name: "Ghost", exact: true }).click();
  assert.equal(await variant.inputValue(), "ghost");
  assert.equal(Number(await travel.inputValue()), overrides.ghost.pressedHeight ?? heights.pressedHeight);
  const ghostOffset = lab.getByRole("spinbutton", { name: "Hover height (px)", exact: true });
  assert.equal(Number(await ghostOffset.inputValue()), overrides.ghost.hoverHeight ?? heights.hoverHeight);
  const inheritOffset = inherited("Hover height (px)");
  await inheritOffset.uncheck();
  await ghostOffset.fill("-7");
  await inheritOffset.check();
  assert.equal(await ghostOffset.isDisabled(), true);
  assert.equal(Number(await ghostOffset.inputValue()), heights.hoverHeight);
  await lab.reload();
  assert.equal(await variant.inputValue(), "ghost");
  await variant.selectOption("primary");
  assert.equal(await travel.inputValue(), "15.75");
  await lab.getByRole("button", { name: "Reset variant" }).click();
  assert.equal(await travel.inputValue(), primaryTravel);
  const components = lab.getByRole("navigation", { name: "Components" });
  await components.getByRole("link", { name: "Card" }).click();
  assert.equal(await components.getByRole("link", { name: "Card" }).getAttribute("aria-current"), "page");
  const cardsBoard = lab.getByRole("region", { name: "Card previews" });
  const samples = cardsBoard.locator("[data-oyn-card]");
  await samples.first().locator(":scope > [data-oyn-layer] canvas").waitFor();
  const boxes = await samples.evaluateAll(cards => cards.map(card => {
    const { x, y, width, height } = card.getBoundingClientRect();
    return { x, y, width, height };
  }));
  assert.deepEqual(boxes.map(({width, height}) => [width, height]), [[640,480], [320,240]]);
  assert.ok(boxes[1].y >= boxes[0].y + 480 && boxes[1].x === boxes[0].x + 160);
  const card = samples.first();
  const faceImage = () => card.evaluate(async el => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const canvas = el.querySelector(":scope > [data-oyn-layer] canvas");
    const image = await new Promise(resolve => canvas.toBlob(resolve));
    return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await image.arrayBuffer()))).join(",");
  });
  const shadowStrip = () => card.evaluate(async el => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const canvas = el.querySelector(":scope > [data-oyn-layer] canvas");
    const bitmap = await createImageBitmap(await new Promise(resolve => canvas.toBlob(resolve)));
    const pad = Math.round(-parseFloat(canvas.style.left) * bitmap.width / canvas.getBoundingClientRect().width);
    const ctx = new OffscreenCanvas(pad, 1).getContext("2d");
    ctx.drawImage(bitmap, 0, Math.floor(bitmap.height / 2), pad, 1, 0, 0, pad, 1);
    bitmap.close();
    return Array.from(ctx.getImageData(0, 0, pad, 1).data);
  });
  await lab.emulateMedia({ colorScheme: "light" });
  await card.hover({ position: { x: 40, y: 240 } });
  const left = await shadowStrip();
  await card.hover({ position: { x: 600, y: 240 } });
  assert.notDeepEqual(await shadowStrip(), left, "The cast shadow follows the pointer across the card");
  const idle = await faceImage();
  await lab.mouse.down();
  assert.equal(await faceImage(), idle, "Pressing at the same pointer position leaves the card at rest");
  await lab.mouse.up();
  await card.getByRole("button", { name: "Count · 0" }).click();
  await card.getByRole("button", { name: "Count · 1" }).waitFor();
  const cardPanel = lab.getByRole("complementary", { name: "Card tuning" });
  const cardHeight = cardPanel.getByRole("spinbutton", { name: "Resting elevation (px)" });
  const originalHeight = await cardHeight.inputValue();
  await cardPanel.getByRole("checkbox", { name: "Use default for Resting elevation (px)" }).uncheck();
  await cardHeight.fill("-12");
  await cardHeight.press("Enter");
  assert.notEqual(await faceImage(), idle, "Card tuning changes the registry card preview");
  await cardPanel.getByRole("button", { name: "Reset card" }).click();
  assert.equal(await cardHeight.inputValue(), originalHeight);
  const cardInherit = label => cardPanel.getByRole("checkbox", { name: "Use default for " + label, exact: true });
  const reflections = cardPanel.getByRole("checkbox", { name: "Pointer reflections", exact: true });
  await cardInherit("Pointer reflections").uncheck();
  await reflections.check();
  const sampleFace = async () => {
    await card.hover({ position: { x: 80, y: 160 } });
    return faceImage();
  };
  const reflected = await sampleFace();
  const keyLabel = "Key light brightness on hover";
  const keyScale = cardPanel.getByRole("spinbutton", { name: keyLabel });
  await cardInherit(keyLabel).uncheck();
  const outsideCard = async () => {
    const bounds = await card.boundingBox();
    await lab.mouse.move(bounds.x - 2, bounds.y + 160);
    return faceImage();
  };
  await keyScale.fill("1");
  await keyScale.press("Enter");
  const fullOutside = await outsideCard();
  const fullInside = await sampleFace();
  await keyScale.fill("0");
  await keyScale.press("Enter");
  assert.equal(await outsideCard(), fullOutside, "Card override preserves the Key light outside");
  assert.notEqual(await sampleFace(), fullInside, "Card override dims the Key light inside");
  await cardInherit(keyLabel).check();
  await reflections.uncheck();
  assert.notEqual(await sampleFace(), reflected, "Pointer reflections affect the rendered card");
  await reflections.check();
  await cardInherit("Raised face contrast").uncheck();
  const contrast = cardPanel.getByRole("spinbutton", { name: "Raised face contrast" });
  await contrast.fill("0");
  await contrast.press("Enter");
  const flat = await sampleFace();
  await contrast.fill("4");
  await contrast.press("Enter");
  assert.notEqual(await sampleFace(), flat, "Raised face contrast changes directional shading");
  for (const toggle of await cardPanel.getByRole("checkbox", { name: /^Use default for / }).all())
    await toggle.check();
  assert.equal(await reflections.isDisabled(), true);
  assert.equal(await contrast.isDisabled(), true);
  let savedCard;
  await lab.route("**/api/button-defaults/?component=card", async route => {
    savedCard = route.request().postDataJSON();
    await route.fulfill({ status: 204 });
  });
  await cardPanel.getByRole("button", { name: "Save as defaults" }).click();
  await cardPanel.getByText("Defaults saved.").waitFor();
  assert.deepEqual(savedCard, {}, "Inherited card properties are omitted when saving");
  const native = await browser.newPage();
  await native.addInitScript(() => Object.defineProperty(navigator, "gpu", { value: undefined }));
  await native.goto(lab.url());
  const nativeCard = native.locator("[data-oyn-card]").first();
  await nativeCard.hover();
  assert.deepEqual(await nativeCard.evaluate(el => {
    const style = getComputedStyle(el);
    return [el.hasAttribute("data-oyn-active"), style.backgroundColor, style.boxShadow, style.borderTopStyle, style.borderTopWidth];
  }), [false, "rgba(0, 0, 0, 0)", "none", "solid", "1px"]);
  await native.close();
  await components.getByRole("link", { name: "Button" }).click();
  await lab.getByRole("heading", { name: "Button tuning" }).waitFor();
  console.log("PASS: Card sizes, passive surface, nested buttons, tuning and navigation.");
  console.log("PASS: Component Lab variant selection, preview, draft restoration and reset.");
  console.log("PASS: Surface Lab previews, tuning and draft restoration.");
} finally {
  await browser?.close();
  await server.close();
}
