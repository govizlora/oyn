import { ceramic } from "@oyn/materials";
import { bindDisc } from "./turn-disc.js";
import { orange } from "./display-wave.js";
import { createEngine, createSurface } from "@oyn/core";
import { studioFinish, aluminum, porcelain } from "./finish.js";
import { recorderStudio } from "./recorder-studio.js";
import { drive, chassis, caps } from "./recorder-parts.js";
import { createTransport } from "./sound.js";
import { createInspection } from "./inspection.js";
export function mountRecorder(root, inputs, grainControl) {
  const $ = (selector) => root.querySelector(selector);
  root.style.setProperty("--mount-scale", String(recorderStudio.mountScale));
  const engine = createEngine(),
    clean = [];
  const focusMode = new AbortController();
  const register = createInspection(root, focusMode.signal);
  const focusOptions = { capture: true, signal: focusMode.signal };
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Tab") root.setAttribute("data-tab-focus", "");
    },
    focusOptions,
  );
  window.addEventListener(
    "pointerdown",
    () => {
      root.removeAttribute("data-tab-focus");
    },
    focusOptions,
  );
  clean.push(() => focusMode.abort());
  if (root.classList.contains("recorder-demo")) {
    for (const [selector, elevation] of [[".mode-track", -3.2], [".mode-thumb", 3]]) {
      clean.push(createSurface(engine, { material: ceramic, props: { elevation } }).bind($(selector)));
    }
  }
  const pitch =
    ((parseFloat(getComputedStyle($(".housing")).getPropertyValue("--pitch")) ||
      0) *
      Math.PI) /
    180;
  function bind(el, kind, w, h, r, x, y, target, caption) {
    const props = { form: [kind, w, h, r], centre: [x, y], pitch };
    return attach(el, studioFinish, props, target, caption);
  }
  function attach(el, material, props, target, caption) {
    props = { ...props, scene: recorderStudio };
    let surface, off;
    register(
      (visible) => {
        if (visible && !off && !engine.failed) {
          surface = createSurface(engine, { material, props });
          off = surface.bind(el);
          surface.update(props);
        } else if (!visible && off) {
          off();
          off = null;
        }
      },
      target,
      caption,
    );
    clean.push(() => off?.());
    return (changes) => {
      Object.assign(props, changes);
      if (off) surface.update(changes);
    };
  }
  bind($(".cast"), 6, 912.4, 408, 0, 44, 0);
  bind($(".track"), 9, 59, 33, 14, 460.2, -56);
  bind(
    $(".thumb"),
    8,
    32,
    30,
    12,
    460.2,
    -56,
    $(".loop"),
    ["Ribbed satin finish", '<input type="checkbox">'],
  );
  const deckFinish = attach(
    $(".deck .plate-face"),
    aluminum(drive),
    {
      centre: [-208.2, 0],
      pitch,
      mount: 1,
    },
    $(".deck"),
    ["Aluminum", '<div>'],
  );
  const panelFinish = attach(
    $(".panel .plate-face"),
    aluminum(chassis),
    {
      centre: [252.2, 0],
      pitch,
      mount: 2,
    },
    $(".panel"),
    ["Aluminum", '<div>'],
  );
  grainControl?.((grain) => {
    deckFinish({ grain });
    panelFinish({ grain });
  });
  const display = $(".display");
  root.querySelector(".housing").style.setProperty("--orange", orange);
  const updateDisplay = bind(
    display,
    5,
    404,
    90,
    14,
    218.2,
    -147,
    display,
    ["Glossy ceramic display", '<output>'],
  );
  const rotor = $(".rotor"),
    rotate = bind(
      rotor,
      1,
      386.8,
      386.8,
      193.4,
      -208.2,
      0,
      $(".bearing"),
      ["Satin ceramic", '<input type="range">'],
    );
  const keys = [...root.querySelectorAll(".key")],
    cues = keys.slice(0, 4);
  keys.forEach((k, i) => {
    const { shape, centre } = caps[i];
    attach(
      k,
      porcelain(shape),
      { centre, pitch, keyShadow: true },
      k,
      ["Porcelain", '<button>'],
    );
  });
  const elapsed = $("#elapsed").firstChild;
  const loop = $(".loop input");
  const slider = $(".bearing input");
  const transport = createTransport({
    slider,
    readout: $("#take"),
    record: $(".rec"),
    loop,
    onPosition(f, seconds) {
      rotate({ angle: f * 2 * Math.PI });
      updateDisplay({ position: f });
      const time = Math.floor(seconds / 60) + ":" + (seconds % 60).toFixed(1).padStart(4, "0");
      if (elapsed.data !== time) elapsed.data = time;
    },
    onSelect(n) {
      cues.forEach((b, i) =>
        b.setAttribute("aria-pressed", String(i + 1 === n)),
      );
    },
    onWave(samples) {
      updateDisplay({ samples });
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
  transport.select(1);
  engine.start(false, inputs);
  return () => {
    transport.dispose();
    clean.forEach((off) => off?.());
    engine.stop();
  };
}
