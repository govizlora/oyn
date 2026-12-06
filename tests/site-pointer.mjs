import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { PNG } from "pngjs";
import { chromium, devices } from "playwright";
import { createStudyPointer } from "../apps/docs/pointer.js";

// Deterministic source checks: one clock, live preferences, cleanup and handoff.
class Host extends EventTarget {
  innerWidth = 390;
  innerHeight = 844;
  document = Object.assign(new EventTarget(), {
    hidden: false,
    hasFocus: () => true,
  });
  media = new Map();
  frames = new Map();
  id = 0;
  matchMedia(query) {
    if (!this.media.has(query))
      this.media.set(
        query,
        Object.assign(new EventTarget(), { matches: false }),
      );
    return this.media.get(query);
  }
  requestAnimationFrame = (fn) => {
    const id = ++this.id;
    this.frames.set(id, fn);
    return id;
  };
  cancelAnimationFrame = (id) => this.frames.delete(id);
  tick(now) {
    const frames = [...this.frames.values()];
    this.frames.clear();
    frames.forEach((fn) => fn(now));
  }
  emit(type, props) {
    this.dispatchEvent(Object.assign(new Event(type), props));
  }
}
const host = new Host();
const source = createStudyPointer(host);
const read = () => source.inputs.pointer.getSnapshot().position;
assert.deepEqual(read(), { x: 195, y: 422 });
const off = source.inputs.pointer.subscribe(() => {});
const off2 = source.inputs.pointer.subscribe(() => {});
assert.equal(host.frames.size, 1);
host.tick(0);
host.tick(3000);
assert.notDeepEqual(read(), { x: 195, y: 422 });
const beforeBlur = read();
host.emit("blur", {});
host.tick(5000);
assert.equal(host.frames.size, 0);
assert.deepEqual(read(), beforeBlur);
host.emit("focus", {});
const reduced = host.matchMedia("(prefers-reduced-motion: reduce)");
reduced.matches = true;
reduced.dispatchEvent(new Event("change"));
assert.equal(host.frames.size, 0);
reduced.matches = false;
reduced.dispatchEvent(new Event("change"));
assert.equal(host.frames.size, 1);
host.document.hidden = true;
host.document.dispatchEvent(new Event("visibilitychange"));
assert.equal(host.frames.size, 0);
host.document.hidden = false;
host.document.dispatchEvent(new Event("visibilitychange"));
assert.equal(host.frames.size, 1);
host.innerWidth = 430;
host.emit("resize", {});
assert.deepEqual(read(), { x: 215, y: 422 });
host.emit("touchstart", {
  changedTouches: [{ identifier: 1 }],
  touches: [{ identifier: 1, clientX: 70, clientY: 90 }],
});
assert.deepEqual(read(), { x: 70, y: 90 });
assert.equal(host.frames.size, 0);
host.emit("touchmove", {
  touches: [
    { identifier: 2, clientX: 10, clientY: 20 },
    { identifier: 1, clientX: 80, clientY: 100 },
  ],
});
assert.deepEqual(read(), { x: 80, y: 100 });
host.emit("touchcancel", { changedTouches: [{ identifier: 1 }] });
host.document.dispatchEvent(new Event("visibilitychange"));
assert.equal(host.frames.size, 0);
off();
off2();
host.emit("pointermove", {
  isPrimary: true,
  pointerType: "mouse",
  clientX: 0,
  clientY: 0,
});
assert.deepEqual(read(), { x: 80, y: 100 });
const reconnect = source.inputs.pointer.subscribe(() => {});
assert.equal(host.frames.size, 0);
host.emit("pointermove", {
  isPrimary: true,
  pointerType: "mouse",
  clientX: 30,
  clientY: 40,
});
assert.deepEqual(read(), { x: 30, y: 40 });
assert.equal(source.showCursor(), false);
reconnect();
const idleHost = new Host();
const stopIdle = createStudyPointer(idleHost).inputs.pointer.subscribe(
  () => {},
);
stopIdle();
assert.equal(idleHost.frames.size, 0);

const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "preview",
    "apps/docs",
    "--outDir",
    "out",
    "--host",
    "127.0.0.1",
    "--port",
    "5197",
    "--strictPort",
  ],
  { stdio: "pipe" },
);
let output = "";
server.stdout.on("data", (chunk) => (output += chunk));
server.stderr.on("data", (chunk) => (output += chunk));
const url = "http://127.0.0.1:5197";
let browser;
try {
  for (let i = 0; ; i++) {
    if (server.exitCode !== null) throw Error(output);
    try {
      if ((await fetch(url)).ok) break;
    } catch {}
    if (i > 100) throw Error("Site server did not start: " + output);
    await new Promise((r) => setTimeout(r, 100));
  }
  browser = await chromium.launch({ headless: true, channel: "chrome", args: ["--use-fake-device-for-media-stream"] });
  const page = await browser.newPage({
    ...devices["iPhone 13"],
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  assert.equal(await page.locator("html").evaluate(el => getComputedStyle(el).overscrollBehavior), "none");
  assert.equal(await page.getByText("UI you can feel.", { exact: true }).isVisible(), true);
  const cursor = page.locator("[data-study-cursor]");
  await cursor.waitFor({ state: "visible" });
  const position = () =>
    cursor.evaluate((node) => {
      const m = new DOMMatrix(getComputedStyle(node).transform);
      return [m.m41, m.m42];
    });
  assert.deepEqual(await position(), [195, 332]);
  assert.equal(await cursor.locator("path").getAttribute("fill"), "#111");
  assert.equal(await cursor.locator("path").getAttribute("stroke"), "#fff");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForTimeout(1200);
  assert.notDeepEqual(await position(), [195, 332]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const frozen = await position();
  await page.waitForTimeout(100);
  assert.deepEqual(await position(), frozen);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 120, y: 50 }],
  });
  assert.deepEqual(await position(), [120, 50]);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: 140, y: 80 }],
  });
  await page.waitForTimeout(60);
  assert.deepEqual(await position(), [140, 80]);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForTimeout(250);
  assert.deepEqual(await position(), [140, 80]);
  await page.goto(url);
  const instrument = page.locator(".field-recorder");
  assert.equal(await instrument.locator("#take").innerText(), "TAKE 01");
  await instrument.locator(".display[data-oyn-active] canvas").waitFor();
  assert.equal(await instrument.locator(".display canvas").count(), 1);
  const materials = instrument.getByRole("switch", { name: "Material layer" });
  const trackColor = () => instrument.locator(".mode-track").evaluate(el => getComputedStyle(el).backgroundColor);
  assert.equal(await materials.isChecked(), true);
  assert.equal(await trackColor(), "rgb(255, 110, 0)");
  await materials.tap();
  assert.equal(await materials.isChecked(), false);
  assert.equal(await trackColor(), "rgba(0, 0, 0, 0)");
  assert.ok(await instrument.getByText(/We added a border/).isVisible());
  assert.equal(await instrument.locator(".bridge").count(), 0);
  for (const n of [1, 2, 4, 3]) {
    const key = instrument.getByRole("button", {name: "Take " + n});
    await key.tap();
    assert.equal(await key.getAttribute("aria-pressed"), "true");
    assert.equal(await instrument.locator(".display").evaluate(el => [...el.querySelectorAll("*")].map(child => child.localName).join(" ")), "span strong small");
  }
  assert.equal(await instrument.locator("#take").innerText(), "TAKE 03");
  await instrument.getByRole("button", { name: "Take 1" }).tap();
  assert.equal(await instrument.locator(".annotation code").innerText(), "<button>");
  const samples = page.getByRole("region", { name: "Component samples" });
  assert.equal(await samples.locator("figure").count(), 5);
  const favorite = samples.getByRole("button", { name: "Favorite" });
  await favorite.tap();
  assert.equal(await favorite.getAttribute("aria-pressed"), "true");
  await favorite.tap();
  assert.equal(await favorite.getAttribute("aria-pressed"), "false");
  const cells = samples.locator(".sample-grid > *");
  assert.equal(await cells.count(), 6);
  assert.ok(await cells.evaluateAll(nodes => nodes.every((node, i) => !i ||
    node.getBoundingClientRect().top >= nodes[i - 1].getBoundingClientRect().bottom - 1)),
    "Phone samples stack one per row");
  assert.ok(await cells.evaluateAll(nodes => nodes.every(node => {
    const { width, height } = node.getBoundingClientRect();
    return Math.abs(width - height) < 1 && getComputedStyle(node).borderTopWidth === "0px";
  })), "All six samples occupy borderless squares");
  assert.deepEqual(
    await samples.getByRole("button", { name: "Button", exact: true }).evaluate(el => [
      el.offsetHeight, getComputedStyle(el).borderRadius,
    ]),
    [32, "8px"],
  );
  await samples.locator(".sample-card[data-oyn-active]").waitFor();
  assert.ok(await samples.locator("code span").count() > 1);
  await samples.getByRole("tab", { name: "03" }).tap();
  assert.ok(await samples.getByRole("tabpanel", { name: "03" }).isVisible());
  const pageBackground = () =>
    page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  await page.emulateMedia({ colorScheme: "light" });
  assert.equal(await pageBackground(), "rgb(239, 239, 239)");
  await page.getByRole("tab", { name: "Dark" }).tap();
  await page.waitForTimeout(400);
  assert.equal(await pageBackground(), "rgb(10, 10, 10)");
  assert.equal(await samples.evaluate(el => getComputedStyle(el).colorScheme), "dark");
  await page.screenshot({ path: "/tmp/oyn-pointer-dark.png" });
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 740 });
    await page.reload();
    await page.locator(".field-recorder").getByRole("button", { name: "Play" }).waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  }
  const reader = await browser.newPage({ javaScriptEnabled: false });
  await reader.goto(url);
  await reader.getByRole("link", { name: "Docs", exact: true }).click();
  assert.equal(
    await reader.getByRole("heading", { level: 1 }).innerText(),
    "Getting started",
  );
  await reader.getByRole("link", { name: "Explore components" }).click();
  await reader.getByRole("link", { name: "Button", exact: true }).click();
  assert.equal(
    await reader.locator('link[rel="canonical"]').getAttribute("href"),
    "https://oyn.dev/docs/components/button/",
  );
  assert.match(
    await reader.locator("pre").first().innerText(),
    /shadcn@latest add/,
  );
  await reader.close();
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await desktop.addInitScript(() => {
    const add = Worklet.prototype.addModule;
    Worklet.prototype.addModule = async function(url, ...options) {
      await add.call(this, url, ...options);
      if (String(url).includes("disc-audio")) window.discReady = true;
    };
  });
  await desktop.goto(url);
  await desktop.waitForFunction(() => window.discReady);
  assert.equal(await desktop.locator("iframe").count(), 0);
  const recorder = desktop.locator(".field-recorder");
  const play = recorder.getByRole("button", { name: "Play" });
  await recorder.locator(".cast[data-oyn-active]").waitFor({ state: "attached" });
  const disc = recorder.locator(".rotor[data-oyn-active]");
  await disc.waitFor();
  const sampleDisc = async (x, y) => {
    await desktop.mouse.move(x, y);
    await disc.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return disc.screenshot();
  };
  const left = await sampleDisc(100, 120);
  assert.notDeepEqual(await sampleDisc(1150, 120), left, "Page hover moves the recorder light before focus");
  const heldLight = await disc.screenshot();
  for (const event of ["pointerout", "blur", "focus"]) {
    await desktop.evaluate(async type => {
      window.dispatchEvent(type === "pointerout" ? new PointerEvent(type, {relatedTarget:null}) : new Event(type));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, event);
    assert.deepEqual(await disc.screenshot(), heldLight, `Recorder lighting holds on ${event}`);
  }
  const box = await disc.boundingBox();
  assert.notDeepEqual(await sampleDisc(box.x + 50, box.y + 60), await sampleDisc(box.x + 180, box.y + 90), "Hover within the recorder moves the light without a click");
  const body = await recorder.locator(".housing").boundingBox();
  async function brightness(u, v) {
    const clip = { x: body.x + u * body.width, y: body.y + v * body.height, width: 12, height: 12 };
    const {data} = PNG.sync.read(await desktop.screenshot({clip}));
    return data.reduce((sum, value, i) => sum + (i % 4 === 3 ? 0 : value), 0) / (data.length * .75);
  }
  const faceLight = async (u, v) => {
    await desktop.mouse.move(body.x + u * body.width, body.y + v * body.height);
    await disc.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return [await brightness(.954, .64), await brightness(.61, .69)];
  };
  const near = await faceLight(.94, .88), far = await faceLight(.02, .07);
  assert.ok(near[0] - far[0] > 25 && near[1] - far[1] > 6, "Metal and porcelain show a moving highlight");
  const cue = recorder.getByRole("button", { name: "Take 1" });
  await cue.hover();
  await cue.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  assert.equal(await cue.evaluate(el => Number(getComputedStyle(el).getPropertyValue("--hover-fill"))), 1);
  await desktop.context().grantPermissions(["microphone"]);
  await recorder.getByRole("button", {name:"Record", exact:true}).click();
  await recorder.locator("#elapsed").filter({hasText:/0:0[1-5]/}).waitFor();
  const recording = await recorder.evaluate(async root => {
    const rotor = root.querySelector(".rotor canvas");
    const display = root.querySelector(".display canvas");
    let discFrames = 0, displayFrames = 0, staticFrames = 0, layoutWrites = 0;
    const proto = GPUCanvasContext.prototype, original = proto.getCurrentTexture;
    proto.getCurrentTexture = function() {
      if (this.canvas === rotor) discFrames++;
      else if (this.canvas === display) displayFrames++;
      else if (root.contains(this.canvas)) staticFrames++;
      return original.call(this);
    };
    const observer = new MutationObserver(rs => layoutWrites += rs.length);
    observer.observe(root, {subtree:true, childList:true, attributes:true, attributeFilter:["style","class"]});
    try {
      for (let i=0; i<30; i++) await new Promise(requestAnimationFrame);
      return { discFrames, displayFrames, staticFrames, layoutWrites };
    } finally { proto.getCurrentTexture = original; observer.disconnect(); }
  });
  assert.ok(recording.discFrames > 15 && recording.displayFrames > 15, JSON.stringify(recording));
  assert.equal(recording.staticFrames, 0);
  assert.equal(recording.layoutWrites, 0);
  await recorder.getByRole("button", {name:"Stop", exact:true}).click();
  await recorder.getByText("TAKE 01", {exact:true}).waitFor();
  await recorder.getByRole("switch", { name: "Material layer" }).click();
  assert.equal(await recorder.locator(".housing canvas").count(), 0);
  assert.equal(await recorder.locator(".signature, .well-floor, .grip").count(), 0);
  const deck = recorder.locator(".deck");
  await deck.hover({position:{x:20,y:20}});
  await deck.locator(".plate-face[data-oyn-active] canvas").waitFor();
  const plate = PNG.sync.read(await deck.screenshot());
  assert.ok(plate.data[4*(Math.floor(plate.height/2)*plate.width+Math.floor(plate.width/2))] > 125, "The exposed deck continues beneath the wheel");
  await recorder.locator(".panel").hover({position:{x:22,y:4}});
  await recorder.locator(".panel .plate-face[data-oyn-active] canvas").waitFor();
  assert.equal(await recorder.locator(".housing canvas").count(), 1);
  const panel = PNG.sync.read(await recorder.locator(".panel").screenshot());
  const sample = (u, v) => panel.data[4*(Math.floor(v*panel.height)*panel.width+Math.floor(u*panel.width))];
  for (const y of [.14,.41]) {
    assert.ok(Math.abs(sample(.46,y)-sample(.87,y)) < 45, "The exposed pocket floor shares the aluminum finish");
  }
  async function pocketContrast(direction) {
    const el = recorder.locator(".panel");
    await el.evaluate(async (node, sign) => {
      const r = node.getBoundingClientRect();
      window.dispatchEvent(new PointerEvent("pointermove", {pointerType:"mouse",isPrimary:true,clientX:r.x+r.width/2,clientY:r.y+r.height*(.5+sign*3)}));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, direction);
    const img = PNG.sync.read(await el.screenshot());
    const row = y => {
      let total = 0;
      for (let x=150;x<170;x++) total += img.data[4*(Math.floor(y*img.height/408)*img.width+Math.floor(x*img.width/496))];
      return total/20;
    };
    return [row(140)-row(121),row(366)-row(389),row(40)-row(18),row(76)-row(96)];
  }
  const above = await pocketContrast(-1), below = await pocketContrast(1);
  assert.ok(above[0]>below[0]+20 && below[1]>above[1]+20, `Pocket rim shadow follows the light: ${above}; ${below}`);
  assert.ok(above[2]>below[2]+20 && below[3]>above[3]+20, `The display sits over a recessed aluminum floor: ${above}; ${below}`);
  await play.hover();
  await recorder.locator('[aria-label="Play"][data-oyn-active]').waitFor();
  assert.equal(await recorder.locator(".housing canvas").count(), 1);
  await play.click();
  await recorder.locator("#elapsed").filter({ hasText: /0:0[1-5]/ }).waitFor();
  await recorder.getByRole("button", { name: "Stop" }).click();
  await recorder.getByRole("switch", { name: "Material layer" }).click();
  await recorder.locator(".cast[data-oyn-active]").waitFor({ state: "attached" });
  await desktop.setViewportSize({ width: 3200, height: 900 });
  assert.notDeepEqual(await sampleDisc(40, 200), await sampleDisc(400, 200),
    "Light keeps moving even when both pointer positions are far beyond the same edge");
  await desktop.setViewportSize({ width: 1920, height: 1080 });
  const ground = recorder.locator(".cast canvas");
  const isolateShadow = await desktop.addStyleTag({ content:
    "html, body { background: white !important } body * { visibility: hidden !important } .cast, .cast * { visibility: visible !important }",
  });
  for (const [x, y] of [[1, 1], [1918, 1], [1918, 1078], [1, 1078]]) {
    await desktop.mouse.move(x, y);
    await ground.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const { width, height, data } = PNG.sync.read(await ground.screenshot());
    const red = (i, j) => data[4 * (j * width + i)];
    assert.ok(red(width >> 1, height >> 1) < 230, "The ground shadow is present");
    if (x === 1 && y === 1) {
      let penumbra = 0;
      for (let i = Math.ceil(width * .75); i < width; i++) {
        const channel = red(i, height >> 1);
        if (channel >= 200 && channel < 254) penumbra++;
      }
      assert.ok(penumbra >= 8, "The distant silhouette fades gradually into the ground");
    }
    for (let i = 0; i < width; i++)
      assert.ok(Math.min(red(i, 0), red(i, height - 1)) >= 254, "Shadow clears the horizontal bitmap edges");
    for (let j = 0; j < height; j++)
      assert.ok(Math.min(red(0, j), red(width - 1, j)) >= 254, "Shadow clears the vertical bitmap edges");
  }
  // The old three displaced silhouettes separated into bands at grazing angles.
  await desktop.setViewportSize({ width: 3840, height: 1080 });
  await desktop.mouse.move(3838, 1050);
  await ground.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const grazing = PNG.sync.read(await ground.screenshot());
  const row = grazing.width * (grazing.height >> 1);
  const ramp = Array.from({ length: grazing.width >> 2 }, (_, x) => grazing.data[4 * (row + x)])
    .filter(channel => channel > 196 && channel < 250);
  assert.ok(new Set(ramp).size >= 40 && ramp.every((v,i) => !i || Math.abs(v-ramp[i-1]) <= 3),
    "A distant pointer produces a continuous gray ramp along the outer housing shadow");
  await isolateShadow.evaluate(el => el.remove());
  const card = await desktop.locator(".sample-card").boundingBox();
  assert.equal(card.width, 120);
  assert.equal(card.height, 80);
  await desktop.goto(url + "/docs/");
  const pin = desktop.getByRole("button", { name: "Pin", exact: true });
  await pin.focus();
  await pin.press("Space");
  assert.equal(await desktop.getByRole("button", { name: "Pin ✓" }).getAttribute("aria-pressed"), "true");
  await desktop.getByText("npm install @oyn/react", { exact: true }).first().waitFor();

  await desktop.goto(url + "/docs/components/button/");
  await desktop.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  const roundButton = desktop.getByRole("button", { name: "Add", exact: true });
  await roundButton.locator("canvas").waitFor();
  const roundBox = await roundButton.boundingBox();
  assert.equal(roundBox.width, roundBox.height);
  assert.ok(await roundButton.evaluate(el => parseFloat(getComputedStyle(el).borderRadius) >= el.clientHeight / 2));
  await roundButton.hover();
  const hostFill = () => roundButton.evaluate(el => getComputedStyle(el).backgroundColor);
  assert.equal(await hostFill(), "rgba(0, 0, 0, 0)", "Ceramic owns the active Primary face");
  const faceBrightness = async () => {
    const { width, height, data } = PNG.sync.read(await roundButton.screenshot());
    return data[4 * (Math.floor(height / 2) * width + Math.floor(width / 4))];
  };
  const raisedBrightness = await faceBrightness();
  await desktop.mouse.down();
  assert.ok(raisedBrightness - await faceBrightness() > 20, "Pressing the dark-theme Primary visibly darkens its face");
  assert.equal(await hostFill(), "rgba(0, 0, 0, 0)", "Press feedback comes from the material");
  await desktop.mouse.up();
  assert.equal(await faceBrightness(), raisedBrightness, "Release restores the hovered face");
  await desktop.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  const radius = (button) => button.evaluate(el => getComputedStyle(el).borderRadius);
  assert.equal(
    await radius(desktop.getByRole("button", { name: "Delete", exact: true })),
    await radius(desktop.getByRole("button", { name: "Cancel", exact: true })),
  );
  const save = desktop.getByRole("button", { name: "Save", exact: true });
  const saving = save.and(desktop.locator('[aria-busy="true"]'));
  await save.click();
  await saving.waitFor();
  assert.ok(await save.isDisabled());
  await saving.waitFor({ state: "detached" });
  assert.ok(await save.isEnabled());
  await desktop.getByRole("link", { name: "Button Group", exact: true }).click();
  const clipboard = desktop.getByRole("group", { name: "Clipboard actions", exact: true });
  const keys = clipboard.getByRole("button");
  await clipboard.locator("button[data-oyn-active]").last().waitFor();
  const corners = () => keys.evaluateAll(buttons => buttons.map(button => {
    const style = getComputedStyle(button);
    return [style.borderTopLeftRadius, style.borderTopRightRadius];
  }));
  assert.deepEqual(await corners(), [["8px", "0px"], ["0px", "0px"], ["0px", "8px"]]);
  const spans = await keys.evaluateAll(buttons => buttons.map(button => {
    const { left, right } = button.getBoundingClientRect();
    return [left, right];
  }));
  assert.equal(spans[0][1], spans[1][0]);
  assert.equal(spans[1][1], spans[2][0]);
  const painted = await clipboard.locator("canvas").evaluateAll(canvases =>
    canvases.map(canvas => {
      const { left, right } = canvas.getBoundingClientRect();
      return [left, right];
    })
  );
  for (const i of [0, 1]) {
    assert.ok(Math.abs(painted[i][1] - spans[i][1]) < 0.02);
    assert.ok(Math.abs(painted[i][1] - painted[i + 1][0]) < 0.02,
      "Adjacent canvases meet at the same fractional CSS edge");
  }
  await clipboard.evaluate(group => { group.dir = "rtl"; });
  assert.deepEqual(await corners(), [["0px", "8px"], ["0px", "0px"], ["8px", "0px"]]);
  await clipboard.evaluate(group => {
    group.removeAttribute("dir");
    const buttons = group.querySelectorAll("button");
    buttons[0].hidden = buttons[2].hidden = true;
  });
  assert.deepEqual(await corners(), [["8px", "8px"]]);
  await clipboard.evaluate(group => {
    group.querySelectorAll("button").forEach(button => { button.hidden = false; });
    group.style.colorScheme = "light";
    group.style.backgroundColor = "white";
  });
  await desktop.emulateMedia({ reducedMotion: "reduce" });
  const join = await keys.last().boundingBox();
  for (const fromBelow of [true, false]) {
    await desktop.mouse.move(join.x, fromBelow ? join.y + join.height + 170 : join.y - 170);
    const strip = PNG.sync.read(await desktop.screenshot({
      clip: { x: Math.round(join.x) - 5, y: Math.ceil(join.y), width: 10, height: Math.floor(join.y + join.height) - Math.ceil(join.y) },
    }));
    const contrast = y => {
      const red = x => strip.data[4 * (y * strip.width + x)];
      return (red(0) + red(9)) / 2 - Math.min(red(4), red(5));
    };
    const rim = contrast(fromBelow ? 0 : strip.height - 1);
    const interior = contrast(fromBelow ? 7 : strip.height - 8);
    assert.ok(rim > interior * 0.35 && rim < interior * 1.4,
      `The groove reaches the far bevel without a dark tip (rim ${rim}, face ${interior})`);
  }
  await keys.nth(1).hover();
  const beforePress = await keys.nth(1).screenshot();
  const neighbor = await keys.first().screenshot();
  const pixels = PNG.sync.read(neighbor);
  const red = x => pixels.data[4 * ((pixels.height >> 1) * pixels.width + x)];
  assert.ok(red(pixels.width - 7) - red(pixels.width - 1) > 12,
    "The groove deepens towards the join on the neighboring key");
  await desktop.mouse.down();
  assert.notDeepEqual(await keys.nth(1).screenshot(), beforePress, "Only the pressed key sinks");
  const neighborPressed = PNG.sync.read(await keys.first().screenshot());
  // A locator screenshot rounds outwards and may include a pixel of the next key.
  for (let y = 1; y < pixels.height - 1; y++) {
    const start = 4 * (y * pixels.width + 1);
    const end = start + 4 * (pixels.width - 2);
    assert.ok(pixels.data.subarray(start, end).equals(neighborPressed.data.subarray(start, end)),
      "The neighboring key keeps its surface while the middle key moves");
  }
  await desktop.mouse.up();
  await desktop.emulateMedia({ reducedMotion: "no-preference" });
  const lab = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await lab.goto(url + "/lab/");
  const tuning = lab.getByRole("complementary", { name: "Surface tuning" });
  assert.deepEqual(await tuning.locator("summary").allTextContents(), ["Button behavior", "Ceramic material"]);
  await tuning.getByText("Button behavior", { exact: true }).click();
  const pressInput = lab.getByRole("spinbutton", { name: "Press travel (px)", exact: true });
  await pressInput.fill("6.375");
  await pressInput.press("Enter");
  assert.equal(await lab.getByRole("slider", { name: "Press travel (px)", exact: true }).inputValue(), "6.375");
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
  const hoverHeight = Number(await lab.getByRole("spinbutton", { name: "Resting elevation (px)", exact: true }).inputValue())
    + Number(await lab.getByRole("spinbutton", { name: "Hover and focus offset (px)", exact: true }).inputValue());
  assert.deepEqual(tapHeights, [hoverHeight - 6.375, hoverHeight], "A same-frame tap subtracts the exact press distance once and restores hover");

  await lab.close();
  const vertical = desktop.getByRole("group", { name: "Zoom controls" });
  await vertical.getByRole("button", { name: "Zoom in" }).press("Space");
  const [upper, lower] = await vertical.locator("canvas").evaluateAll(canvases =>
    canvases.map(canvas => canvas.getBoundingClientRect().toJSON()));
  assert.ok(Math.abs(upper.bottom - lower.top) < 0.02, "Vertical canvases meet at the groove");
  await page.goto(url + "/docs/components/button-group/");
  const touchGroup = page.getByRole("group", { name: "Clipboard actions", exact: true });
  await touchGroup.locator("button[data-oyn-active]").last().waitFor();
  await touchGroup.scrollIntoViewIfNeeded();
  const points = await touchGroup.getByRole("button").evaluateAll(buttons => buttons.map(button => {
    const r = button.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }));
  const clicked = await touchGroup.evaluateHandle(group => {
    const clicks = [];
    group.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (button) clicks.push(button.textContent);
    });
    return clicks;
  });
  async function touchKey(end) {
    await cdp.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [points[0]]});
    if (end) await cdp.send("Input.dispatchTouchEvent", {type: "touchMove", touchPoints: [end]});
    await cdp.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
  }
  await touchKey(null);
  await touchKey(points[2]);
  await touchKey({ x: points[2].x + 45, y: points[2].y });
  assert.deepEqual(await clicked.jsonValue(), ["Cut", "Paste"]);

  await desktop.goto(url + "/docs/components/tabs/");
  await desktop.locator("[data-study-cursor]").waitFor({ state: "attached" });
  assert.equal(await desktop.locator("[data-study-cursor]").isVisible(), false);
  await desktop.mouse.move(400, 300);
  assert.equal(await desktop.locator("[data-study-cursor]").isVisible(), false);
  // Test the moving surface, not just the final selected label.
  const rail = desktop.getByRole("tablist", { name: "Ceramic details" });
  await rail
    .locator(
      "css=:scope[data-oyn-active] > [data-oyn-indicator][data-oyn-active]",
    )
    .waitFor();
  const glide = await rail.evaluate(async (track) => {
    const thumb = track.querySelector("[data-oyn-indicator]");
    const target = track.querySelectorAll('[role="tab"]')[2];
    const x = () => thumb.getBoundingClientRect().left;
    const start = x();
    const end = target.getBoundingClientRect().left;
    target.click();
    const frames = [];
    for (let i = 0; i < 60; i++) {
      await new Promise(requestAnimationFrame);
      frames.push({
        x: x(),
        opacity: Number(
          getComputedStyle(
            track.parentElement.querySelector('[role="tabpanel"]:not([inert],[hidden])'),
          ).opacity,
        ),
      });
      if (Math.abs(x() - end) < 1) break;
    }
    return {
      start,
      end,
      frames,
      sameThumb: thumb === track.querySelector("[data-oyn-indicator]"),
    };
  });
  assert.ok(
    glide.sameThumb &&
      glide.frames.some(
        ({ x, opacity }) =>
          x > glide.start + 1 &&
          x < glide.end - 1 &&
          opacity > 0 &&
          opacity < 1,
      ),
  );
  assert.ok(Math.abs(glide.frames.at(-1).x - glide.end) < 1);
  await desktop.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await rail
      .locator("[data-oyn-indicator]")
      .evaluate((el) => getComputedStyle(el).transitionDuration),
    "0s",
  );
  await rail.getByRole("tab", { name: "Motion" }).focus();
  await desktop.keyboard.press("ArrowLeft");
  assert.ok(await desktop.getByRole("tabpanel", { name: "Light" }).isVisible());
  await desktop.goto(url + "/docs/components/side-nav/");
  const basicNav = desktop.getByRole("navigation", { name: "Workspace", exact: true });
  await basicNav.getByRole("link", { name: "Projects" }).click();
  assert.equal(await basicNav.locator("[aria-current=page]").innerText(), "Projects");
  assert.equal(await basicNav.locator("[aria-busy=true]").count(), 0);
  assert.equal((await basicNav.boundingBox()).width, 240);
  assert.equal((await basicNav.getByRole("link").first().boundingBox()).width, 224);
  assert.equal(await basicNav.locator("[data-oyn-nav-indicator]").getAttribute("data-oyn-button"), "secondary");
  await desktop.emulateMedia({ reducedMotion: "no-preference" });
  const ghost = basicNav.getByRole("link", { name: "Favorites" });
  const travel = await ghost.evaluate(async link => {
    const heights = [];
    const write = GPUQueue.prototype.writeBuffer;
    GPUQueue.prototype.writeBuffer = function(buffer, offset, data, ...rest) {
      if (buffer.size === 128 && data[1] < 0) heights.push(data[1]);
      return write.call(this, buffer, offset, data, ...rest);
    };
    const pointer = (type, buttons) => link.dispatchEvent(new PointerEvent(type, {
      isPrimary: true, pointerId: 1, pointerType: "mouse", buttons,
    }));
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    try {
      pointer("pointerenter", 0);
      await new Promise(resolve => setTimeout(resolve, 250));
      const hover = heights.splice(0);
      pointer("pointerdown", 1);
      await frame();
      await frame();
      const press = heights.splice(0);
      pointer("pointerup", 0);
      await frame();
      await frame();
      return { hover, press, release: heights };
    } finally {
      pointer("pointerleave", 0);
      GPUQueue.prototype.writeBuffer = write;
    }
  });
  assert.ok(travel.hover.some(height => height < 0 && height > -2.79));
  assert.equal(travel.hover.at(-1), Math.fround(-2.8));
  assert.deepEqual(travel.press, [Math.fround(-2.8 - 8)]);
  assert.deepEqual(travel.release, [Math.fround(-2.8)]);
  await desktop.emulateMedia({ reducedMotion: "reduce" });
  const contrastNav = desktop.getByRole("navigation", { name: "High contrast workspace" });
  await contrastNav.getByRole("link", { name: "Favorites" }).click();
  assert.equal(await contrastNav.locator("[aria-current=page]").innerText(), "Favorites");
  assert.equal(await contrastNav.locator("[data-oyn-nav-indicator]").getAttribute("data-oyn-button"), "primary");
  const workspace = desktop.getByRole("navigation", { name: "Workspace with loading" });
  const projectLink = workspace.getByRole("link", { name: "Projects" });
  await projectLink.locator("canvas").waitFor();
  const navSamples = await projectLink.evaluate(async link => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const samples = [];
    const write = GPUQueue.prototype.writeBuffer;
    GPUQueue.prototype.writeBuffer = function(buffer, offset, data, ...rest) {
      if (buffer.size === 128) samples.push({ height: data[1], lit: data[28], position: data[29] });
      return write.call(this, buffer, offset, data, ...rest);
    };
    try {
      for (const [type, buttons] of [["pointerenter", 0], ["pointerdown", 1], ["pointerup", 0]]) {
        link.dispatchEvent(new PointerEvent(type, { isPrimary: true, pointerType: "mouse", pointerId: 1, buttons }));
        await frame();
        await frame();
      }
      link.click();
      await new Promise(resolve => setTimeout(resolve, 150));
      return samples;
    } finally {
      GPUQueue.prototype.writeBuffer = write;
    }
  });
  assert.ok(navSamples.some(sample => Math.abs(sample.height + 2.8) < 0.01), "Hover forms a shallow recess");
  assert.ok(navSamples.some(sample => sample.height === Math.fround(-2.8 - 8)), "Holding a link deepens the recess");
  assert.ok(navSamples.some(sample => sample.lit && sample.height === -5 && sample.position === 0),
    "Reduced motion holds the loading light at the center of the recessed wall");
  await workspace.locator('[href="#projects"][aria-current=page]').waitFor();
  await desktop.emulateMedia({ reducedMotion: "no-preference" });
  const movingLight = await workspace.getByRole("link", { name: "Favorites" }).evaluate(async link => {
    const positions = new Set();
    const write = GPUQueue.prototype.writeBuffer;
    GPUQueue.prototype.writeBuffer = function(buffer, offset, data, ...rest) {
      if (buffer.size === 128 && data[28]) positions.add(data[29]);
      return write.call(this, buffer, offset, data, ...rest);
    };
    try {
      link.click();
      await new Promise(resolve => setTimeout(resolve, 450));
      return positions.size;
    } finally {
      GPUQueue.prototype.writeBuffer = write;
    }
  });
  assert.ok(movingLight > 1, "Pending navigation moves the lower-wall light");
  // Native CSS and the app input remain usable without a GPU; no backend retry.
  const fallback = await browser.newPage({ ...devices["iPhone 13"] });
  await fallback.addInitScript(() =>
    Object.defineProperty(navigator, "gpu", { value: undefined }),
  );
  await fallback.goto(url);
  const nativeRecorder = fallback.locator(".field-recorder");
  await nativeRecorder.getByRole("switch", { name: "Material layer" }).tap();
  await nativeRecorder.getByRole("button", { name: "Take 4" }).tap();
  assert.equal(await nativeRecorder.locator("#take").innerText(), "TAKE 04");
  assert.equal(await nativeRecorder.locator("canvas").count(), 0);
  await fallback.goto(url + "/docs/");
  const nativePin = fallback.locator(".pin-button");
  await nativePin.tap();
  assert.equal(await nativePin.getAttribute("aria-pressed"), "true");
  assert.equal(await nativePin.getAttribute("data-oyn-active"), null);
  assert.notEqual(await nativePin.evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
  await fallback.goto(url + "/docs/components/button/");
  const plainButton = fallback.getByRole("button", { name: "Continue", exact: true }).first();
  const nativeStyle = () => plainButton.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.backgroundColor, style.boxShadow];
  });
  await plainButton.focus();
  await fallback.keyboard.down("Space");
  assert.deepEqual(await nativeStyle(), ["rgba(0, 0, 0, 0)", "none"]);
  await fallback.keyboard.up("Space");
  assert.deepEqual(await nativeStyle(), ["rgba(0, 0, 0, 0)", "none"]);
  await fallback.goto(url + "/docs/components/tabs/");
  await fallback.locator("[data-study-cursor]").waitFor({ state: "visible" });
  await fallback
    .getByLabel("Ceramic details")
    .getByRole("tab", { name: "Light" })
    .tap();
  assert.equal(
    await fallback.getByRole("tabpanel", { name: "Light" }).isVisible(),
    true,
  );
  assert.equal(await fallback.locator("[data-oyn-active]").count(), 0);
  assert.equal(await fallback.getByRole("tabpanel", { name: "Light" })
    .evaluate(el => getComputedStyle(el).transitionDuration), "0s");
  await fallback.goto(url + "/docs/components/side-nav/");
  const nav = fallback.getByRole("navigation", { name: "Workspace with loading" });
  const projects = nav.getByRole("link", { name: "Projects" });
  const favorites = nav.getByRole("link", { name: "Favorites" });
  await projects.focus();
  assert.equal(await nav.locator("[aria-current=page]").innerText(), "Overview");
  await fallback.keyboard.press("Enter");
  await nav.locator('[href="#projects"][aria-busy=true]').waitFor();
  await favorites.tap();
  await nav.locator('[href="#favorites"][aria-busy=true]').waitFor();
  await nav.locator('[href="#favorites"][aria-current=page]').waitFor();
  assert.equal(await nav.locator("[aria-busy=true]").count(), 0);
  assert.equal(await projects.getAttribute("aria-current"), null);
  await fallback.emulateMedia({ reducedMotion: "reduce" });
  const indicator = nav.locator("[data-oyn-nav-indicator]");
  assert.equal(await indicator.evaluate(el => getComputedStyle(el).transitionDuration), "0s");
  const face = await indicator.boundingBox();
  const link = await favorites.boundingBox();
  assert.equal(face.height, 32);
  assert.equal(face.y, link.y);
  assert.equal(await favorites.evaluate(el => getComputedStyle(el).color),
    await projects.evaluate(el => getComputedStyle(el).color));
  assert.deepEqual(errors, []);
  console.log(
    "PASS: site center, arrow, idle motion, reduced motion, visibility, touch takeover/cancel, cleanup, native controls, desktop, narrow layouts and CSS fallback.",
  );
} finally {
  await browser?.close();
  server.kill();
}
