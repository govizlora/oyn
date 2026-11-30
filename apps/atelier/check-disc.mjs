import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
 const page = await browser.newPage({viewport:{width:1440,height:840}});
 for(const tilted of [false,true]){
  await page.goto("http://127.0.0.1:4179/apps/atelier/"+(tilted?"?view=shoulder":""));
  const bearing=page.locator(".bearing"), slider=page.getByRole("slider",{name:"Playback position"});
  await page.waitForFunction(()=>document.querySelector(".rotor").hasAttribute("data-oyn-active"));
  const box=await bearing.boundingBox(), x=box.x+box.width/2, y=box.y+box.height/2;
  const move=(a,r=100)=>{const t=(a-(tilted?8:0))*Math.PI/180;return page.mouse.move(x+r*Math.cos(t),y+r*Math.sin(t)*(tilted?Math.cos(Math.PI/10):1));};
  const value=async()=>Number(await slider.inputValue());
  await move(155);await page.mouse.down();assert.equal(await value(),0);
  await move(-115);assert(Math.abs(await value()-90)<1);
  await move(-115,55);assert(Math.abs(await value()-90)<1);
  await move(-25);assert(Math.abs(await value()-180)<1);
  const held=await value();await move(-25,box.width);await move(45);assert.equal(await value(),held);
  await page.mouse.up();await move(35);await page.mouse.down();await move(5);await page.mouse.up();
  assert(Math.abs(await value()-(held-30))<1);
  const stopped=await value();await slider.press("ArrowRight");assert(await value()>stopped);
  await page.getByRole("button",{name:"Play",exact:true}).click();await page.waitForTimeout(150);
  await move(45);await page.mouse.down();const paused=await value();await page.waitForTimeout(160);assert.equal(await value(),paused);
  await move(15);const scratched=await value();assert(scratched<paused-28);
  await page.mouse.up();await page.waitForTimeout(180);assert(await value()>scratched+3);
  await page.getByRole("button",{name:"Stop",exact:true}).click();
  await page.getByRole("switch").uncheck();await move(10);await page.mouse.down();await move(-30);assert.equal(await value(),0);
  await move(-10);assert(Math.abs(await value()-20)<1);await page.mouse.up();
  await slider.press("End");await move(20);await page.mouse.down();await move(65);assert.equal(await value(),360);
  await move(45);assert(Math.abs(await value()-340)<1);await page.mouse.up();
  assert.equal(await bearing.evaluate(e=>getComputedStyle(e).outlineStyle),"none");
  await slider.press("Tab");await page.keyboard.press("Shift+Tab");
  assert.equal(await bearing.evaluate(e=>getComputedStyle(e).outlineStyle),"solid");
 }
 console.log("PASS: angular grab in both views, seam crossing, radial movement, exit, release, keyboard focus, loop end stops and playback scratch/resume.");
} finally {await browser.close();}
