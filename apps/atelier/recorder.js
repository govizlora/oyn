import { bindDisc } from "./turn-disc.js";
import { barCount, orange, waveStart, waveWidth } from "./display-wave.js";
import { mountGrainControl } from "./grain-control.js";
import { createEngine, createSurface } from "@oyn/core";
import { studioFinish, aluminum, porcelain } from "./finish.js";
import { recorderStudio } from "./recorder-studio.js";
import { drive, chassis, caps } from "./recorder-parts.js";
import { createTransport } from "./sound.js";
const $ = (s) => document.querySelector(s);
if (new URLSearchParams(location.search).get("view") === "shoulder")
  document.documentElement.dataset.view = "shoulder";
const engine = createEngine(),
  clean = [];
const focusMode = new AbortController();
const focusOptions = { capture: true, signal: focusMode.signal };
window.addEventListener("keydown", e => {
  if (e.key === "Tab") document.documentElement.setAttribute("data-tab-focus", "");
}, focusOptions);
window.addEventListener("pointerdown", () => {
  document.documentElement.removeAttribute("data-tab-focus");
}, focusOptions);
clean.push(() => focusMode.abort());
const pitch =
  ((parseFloat(getComputedStyle($(".housing")).getPropertyValue("--pitch")) ||
    0) *
    Math.PI) /
  180;
function bind(el, kind, w, h, r, x, y) {
  const props = { form: [kind, w, h, r], centre: [x, y], pitch };
  return attach(el, studioFinish, props);
}
function attach(el, material, props) {
  props = { ...props, scene: recorderStudio };
  const surface = createSurface(engine, { material, props });
  clean.push(surface.bind(el));
  return (changes) => surface.update({ ...props, ...changes });
}
bind($(".cast"), 6, 912.4, 408, 0, 44, 0);
bind($(".well-floor"), 7, 404, 282, 14, 218.2, 51);
bind($(".track"), 9, 59, 33, 14, 460.2, -56);
bind($(".thumb"), 8, 32, 30, 12, 460.2, -56);
const deckFinish = attach($(".deck .plate-face"), aluminum(drive), {
  centre: [-208.2, 0],
  pitch,
  mount: 1,
});
const panelFinish = attach($(".panel .plate-face"), aluminum(chassis), {
  centre: [252.2, 0],
  pitch,
  mount: 2,
});
mountGrainControl(grain => { deckFinish({grain}); panelFinish({grain}); });
const display = $(".display");
display.style.setProperty("--wave-start",waveStart*100+"%");
display.style.setProperty("--wave-width",waveWidth*100+"%");
document.querySelector(".housing").style.setProperty("--orange",orange);
const updateDisplay = bind(display, 5, 404, 90, 14, 218.2, -147);
const rotor = $(".rotor"),
  rotate = bind(rotor, 1, 386.8, 386.8, 193.4, -208.2, 0);
const keys = [...document.querySelectorAll(".key")],
  cues = keys.slice(0, 4);
keys.forEach((k, i) => {
  const { shape, centre } = caps[i];
  attach(k, porcelain(shape), { centre, pitch, keyShadow: true });
});
const wave = $(".wave"),
  bars = Array.from({ length: barCount }, () =>
    wave.appendChild(document.createElement("i")),
  );
const loop = $(".loop input");
const slider = $(".bearing input");
const transport = createTransport({
  slider,
  readout: $("#take"),
  record: $(".rec"),
  loop,
  onPosition(f, seconds) {
    const degrees = f * 360;
    rotor.style.setProperty("--turn", degrees + "deg");
    rotate({angle: degrees * Math.PI / 180});
    updateDisplay({position:f});
    wave.style.setProperty("--position", 100 * f + "%");
    $("#elapsed").textContent =
      Math.floor(seconds / 60) +
      ":" +
      (seconds % 60).toFixed(1).padStart(4, "0");
  },
  onSelect(n) {
    cues.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === n)));
  },
  onWave(peaks) {
    updateDisplay({samples: peaks});
    bars.forEach((b, i) => {
      b.style.height = (peaks[i] < 0 ? 0 : 4 + peaks[i] * 90) + "%";
    });
  },
});
clean.push(bindDisc(slider.parentElement, slider, transport));
cues.forEach((b, i) => (b.onclick = () => transport.select(i + 1)));
$(".rec").onclick = transport.capture;
$("[aria-label=Play]").onclick = transport.play;
$("[aria-label=Stop]").onclick = transport.stop;
loop.onchange = () => {
  transport.setLoop(loop.checked);
  engine.requestDraw();
};
// A drag lands at its detent. A tap or Space retains the checkbox's native activation.
let start = null,
  dragged = false;
loop.onpointerdown = (e) => {
  start = e.clientX;
  dragged = false;
  loop.setPointerCapture(e.pointerId);
};
loop.onpointerup = (e) => {
  if (start !== null && Math.abs(e.clientX - start) > 4) {
    const b = loop.getBoundingClientRect();
    loop.checked = e.clientX > b.x + b.width / 2;
    loop.dispatchEvent(new Event("change"));
    dragged = true;
  }
  start = null;
};
loop.onpointercancel = () => {
  start = null;
  dragged = false;
};
loop.onclick = (e) => {
  if (dragged) {
    e.preventDefault();
    dragged = false;
  }
};
transport.select(2);
engine.start();
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    transport.dispose();
    clean.forEach((off) => off?.());
    engine.stop();
  });
