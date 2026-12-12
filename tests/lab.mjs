import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createServer } from "vite";
import { chromium } from "playwright";

if (!existsSync(new URL("../apps/lab/package.json", import.meta.url))) {
  console.log("Skipping Material Lab checks (local app is absent).");
  process.exit(0);
}

const server = await createServer({
  root: "apps/lab",
  server: { port: 5198, strictPort: false },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ headless: true, channel: "chrome" });
  const lab = await browser.newPage({ reducedMotion: "reduce" });
  const button = (name) => lab.getByRole("button", { name, exact: true });
  const field = (name) => lab.getByRole("spinbutton", { name, exact: true });
  let saved;
  await lab.route("**/api/defaults", async (route) => {
    saved = route.request().postDataJSON();
    await route.fulfill({ status: 204 });
  });
  await lab.goto(server.resolvedUrls.local[0]);
  await button("Dial").locator("canvas").waitFor();
  const original = await field("Raised shading").inputValue();
  const next = original === "0.25" ? "0.5" : "0.25";
  await field("Raised shading").fill(next);
  await button("Button").click();
  const preset = lab.getByLabel("Button preset");
  await preset.selectOption("ghost");
  const travel = field("Pressed");
  const previous = await travel.inputValue();
  const height = previous === "6.375" ? "-7" : "6.375";
  await travel.fill(height);
  await lab.reload();
  assert.equal(await preset.inputValue(), "ghost");
  assert.equal(await travel.inputValue(), height);
  await button("Reset").click();
  assert.equal(await travel.inputValue(), previous);
  await button("Ceramic").click();
  assert.equal(await field("Raised shading").inputValue(), next);
  await button("Save as default").click();
  await lab.getByText("Saved to finish-defaults.ts").waitFor();
  assert.equal(saved.scope, "Ceramic");
  assert.deepEqual(saved.values, {
    ...saved.base,
    raisedDirectionalShading: Number(next),
  });
  await button("Card").click();
  const cards = lab.locator("[data-oyn-card]");
  await cards.first().locator(":scope > [data-oyn-layer] canvas").waitFor();
  await cards
    .first()
    .getByRole("button", { name: "Increase quantity" })
    .click();
  assert.deepEqual(await cards.locator("output").allTextContents(), ["2", "1"]);
  while (await button("Use shared value").count())
    await button("Use shared value").first().click();
  if (await button("Save as default").isEnabled()) {
    await button("Save as default").click();
    await lab.getByText("Saved to card-preset.ts").waitFor();
    assert.deepEqual(saved.values, {});
  }
  console.log(
    "PASS: Material Lab live surfaces, isolated drafts, reset and inherited defaults.",
  );
} finally {
  await browser?.close();
  await server.close();
}
