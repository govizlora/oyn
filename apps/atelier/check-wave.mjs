import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { barCount, waveStart, waveWidth } from "./display-wave.js";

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
    const heights = new Array(barCount).fill(0);
    let needleX = 0, orangePixels = 0;
    const needleRows = new Set();
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = 4*(y*width+x);
      const [r,g,b] = data.subarray(i,i+3);
      const pos = ((x+.5)/width-waveStart)/waveWidth*barCount;
      const iBar = Math.floor(pos);
      if (iBar>=0 && iBar<barCount && x===Math.floor(width*(waveStart+waveWidth*(iBar+.5)/barCount)) &&
          b>155 && r>150 && b>=r) heights[iBar]++;
      if (r-g > 40 && g-b > 15) { needleX += x; orangePixels++; needleRows.add(y); }
    }

    assert(needleRows.size > height*.92, "The bridge must remain visible across the lifted bars");
    return { heights, x: needleX/orangePixels };
  }
  const before = await read("needle");
  await page.mouse.move(rect.x + rect.width*.43, rect.y+rect.height*.6);
  const hover = await read("hover");
  const focused = Math.floor((.43-waveStart)/waveWidth*barCount);
  assert(hover.heights[focused] > before.heights[focused]*1.32, "The nearest bar grows toward the viewer");
  for (let i=0;i<35;i++) if(Math.abs(i-focused)>5)
    assert(Math.abs(hover.heights[i]-before.heights[i])<=3, "Distant bars keep their height");
  assert(Math.abs(hover.x-before.x)<2, "Hover must not seek");
  await page.mouse.move(0,0);
  const after = await read("return");
  assert(Math.abs(after.heights[focused]-before.heights[focused])<=2, "Lift should return to the needle");
  assert.equal(await transport.inputValue(),"210");
  console.log("PASS: raised playhead, pointer lift and return to transport.");
} finally { await browser.close(); }
