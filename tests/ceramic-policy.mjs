import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { createCeramicMaterial } from "../packages/materials/dist/ceramic/index.js";
import { ceramicFinish } from "../packages/materials/dist/ceramic/finish.js";

for (const color of ["#fff", "#000", "#f00", undefined]) {
  const light = ceramicFinish({ color, shadowStrength: 1, pointerGlow: true }, "light");
  const dark = ceramicFinish({ color, shadowStrength: 1, pointerGlow: true }, "dark");
  assert.deepEqual(light.values, dark.values);
  assert.equal(dark.values[14], 1);
  assert.ok(dark.values[23] > 0);
}
assert.throws(() => ceramicFinish({ color: "inverse" }), /Unsupported/);
assert.throws(() => ceramicFinish({ color: "light-dark(#000, invalid)" }), /Unsupported/);
assert.throws(
  () => createCeramicMaterial({ color: { light: "#fff", dark: "#000" } }),
  /single string/,
);
for (const [key, value] of [
  ["pointerGlow", "false"],
  ["pointerGlowStrength", -0.01],
  ["pointerGlowRadius", -1],
  ["pointerGlowSpread", -1],
  ["coreRadius", -1],
  ["mainDiffuserRadius", -1],
  ["sideDiffuserRadius", -1],
  ["sideLightHeight", -1],
  ["surfaceContactShade", 1.1],
]) {
  assert.throws(() => createCeramicMaterial({ [key]: value }), new RegExp(key));
}
assert.deepEqual(
  ceramicFinish({ pointerGlowRadius: 4, pointerGlowSpread: 6, sideDiffuserScale: 6 }).values,
  ceramicFinish({ coreRadius: 3.04, mainDiffuserRadius: 24, sideDiffuserRadius: 144 }).values,
  "Pixel radii preserve the former lamp dimensions",
);
const independent = ceramicFinish({ sideLightHeight: 24, coreRadius: 3.04, mainDiffuserRadius: 0, sideDiffuserRadius: 100 });
assert.equal(independent.values[20], 24);
assert.deepEqual(independent.values.slice(24, 27), [100, 0, 3.04]);
const fixtureUrl =
  "http://127.0.0.1:5199/tests/fixtures/material-lifecycle.html";
const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "--host",
    "127.0.0.1",
    "--port",
    "5199",
    "--strictPort",
  ],
  { stdio: "pipe" },
);
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(fixtureUrl)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ colorScheme: "light" });
  await page.goto(fixtureUrl);
  const result = await page.evaluate(async () => {
    const { createCeramicMaterial } =
      await import("/packages/materials/src/ceramic/material.ts");
    const hosts = ["light", "dark"].map((colorScheme) => {
      const parent = document.createElement("section");
      parent.style.colorScheme = colorScheme;
      const el = document.createElement("button");
      parent.append(el);
      document.body.append(parent);
      return el;
    });
    let requests = 0;
    const controllers = [];
    const bind = (source, element) => {
      const controller = new AbortController();
      controllers.push(controller);
      return source.bind({
        element,
        signal: controller.signal,
        requestDraw() {},
        requestMeasure() {
          requests++;
        },
        inputs: {
          pointer: {
            subscribe() {
              return () => {};
            },
            getSnapshot() {
              return { position: null };
            },
          },
        },
      });
    };
    const shared = createCeramicMaterial({
      light: { source: "fixed" },
      maxElevation: 32,
      color: "light-dark(#fff, #000)",
    });
    const a = bind(shared, hosts[0]),
      b = bind(shared, hosts[1]);
    const state = (binding) => ({
      color: Array.from(binding.material.parameters.snapshot().slice(4, 8)),
      shadow: binding.material.parameters.get(14),
      passes: [...binding.material.passes],
      elevation: binding.material.parameters.get(1),
    });
    const initial = [state(a), state(b)];
    shared.setElevation(24);
    const elevations = [state(a).elevation, state(b).elevation];
    const stable = a.material.parameters;
    hosts[0].parentElement.style.colorScheme = "only dark";
    await new Promise((r) => setTimeout(r, 30));
    const notified = requests > 0;
    a.measure();
    const manual = state(a);
    const isolated = state(b);
    const sameParameters = stable === a.material.parameters;
    const explicit = bind(
      createCeramicMaterial({ color: "#171717" }),
      hosts[1],
    );
    const override = state(explicit);
    hosts[0].parentElement.style.colorScheme = "light dark";
    a.measure();
    const both = state(a);
    const abortRequests = requests;
    controllers.forEach((c) => c.abort());
    await new Promise((r) => setTimeout(r, 30));
    const afterAbort = requests;
    hosts[0].parentElement.style.colorScheme = "light";
    await new Promise((r) => setTimeout(r, 30));
    const cleanup = requests === afterAbort;
    hosts.forEach((el) => el.parentElement.remove());
    return {
      initial,
      elevations,
      notified,
      manual,
      isolated,
      sameParameters,
      override,
      both,
      cleanup,
      abortRequests,
    };
  });
  assert.deepEqual(
    result.initial.map((s) => s.passes),
    [["surface"], ["surface"]],
  );
  assert.deepEqual(result.initial.map(s => s.color[0]), [1, 0]);
  assert.deepEqual(result.manual.color, [0, 0, 0, 1]);
  assert.deepEqual(result.both.color, [1, 1, 1, 1]);
  assert.ok(result.initial[0].shadow > 0);
  assert.equal(result.initial[0].shadow, result.initial[1].shadow);
  assert.deepEqual(result.elevations, [24, 24]);
  assert.ok(result.notified && result.sameParameters && result.cleanup);
  assert.deepEqual(result.manual.passes, ["surface"]);
  assert.deepEqual(result.override.passes, ["surface"]);
  assert.deepEqual(result.both.passes, ["surface"]);
  assert.deepEqual(result.isolated.passes, ["surface"]);
  console.log(
    "PASS Ceramic policy: transparent defaults, overrides, shadows, inherited CSS, shared targets, setters, cleanup",
  );
} finally {
  await browser?.close();
  server.kill();
}
