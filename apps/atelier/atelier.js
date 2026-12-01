import "../typography.css";
import markup from "./instrument.html?raw";
import { mountRecorder } from "./recorder.js";
import { mountGrainControl } from "./grain-control.js";
const root = document.querySelector(".field-recorder");
root.innerHTML = markup;
if (new URLSearchParams(location.search).get("view") === "shoulder")
  root.dataset.view = "shoulder";
const dispose = mountRecorder(root, undefined, mountGrainControl);
if (import.meta.hot) import.meta.hot.dispose(dispose);
