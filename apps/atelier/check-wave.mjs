import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PNG } from "pngjs";

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 840 } });
  await page.goto("http://127.0.0.1:4179/apps/atelier/");
  const display = page.locator(".display[data-oyn-active]");
  await display.waitFor();
  const rect = await display.boundingBox();
  const transport = page.getByRole("slider", { name: "Playback position" });
  await transport.evaluate(e => { e.value = "210"; e.dispatchEvent(new Event("input")); });

  async function read(name) {
    await page.waitForTimeout(600);
    const shot = await display.screenshot({ path: process.env.WAVE_PREVIEW ? process.env.WAVE_PREVIEW + "-" + name + ".png" : undefined });
    const { width, height, data } = PNG.sync.read(shot);
    const ys = [];
    let needleX = 0, orangePixels = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = 4*(y*width+x);
      const [r,g,b] = data.subarray(i,i+3);
      if (x/width > .39 && x/width < .47 && b > 155 && r > 150 && b >= r) ys.push(y);
      if (r-g > 40 && g-b > 15) { needleX += x; orangePixels++; }
    }
    assert(ys.length > 10);
    assert(orangePixels > height*.45);
    return { y: ys.reduce((a,b) => a+b)/ys.length, x: needleX/orangePixels };
  }
  const before = await read("needle");
  await page.mouse.move(rect.x + rect.width*.43, rect.y+rect.height*.6);
  const hover = await read("hover");
  assert(hover.y < before.y-3, "Nearby bars should lift");
  assert(Math.abs(hover.x-before.x)<2, "Hover must not seek");
  await page.mouse.move(0,0);
  const after = await read("return");
  assert(Math.abs(after.y-before.y)<2, "Lift should return to the needle");
  assert.equal(await transport.inputValue(),"210");
  console.log("PASS: subsurface playhead, pointer lift and return to transport.");
} finally { await browser.close(); }
