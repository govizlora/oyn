import "./grain-control.css";
import { aluminumGrain } from "./finish.js";

export function mountGrainControl(apply) {
  const footer = document.querySelector(".grain-control");
  const label = document.createElement("label");
  const slider = document.createElement("input");
  const value = document.createElement("output");
  slider.type = "range";
  slider.id = "aluminum-grain";
  slider.min = "0";
  slider.max = "0.10";
  slider.step = "0.001";
  slider.value = String(aluminumGrain);
  label.htmlFor = slider.id;
  label.textContent = "Aluminum grain";
  value.htmlFor.add(slider.id);
  value.value = slider.valueAsNumber.toFixed(3);
  slider.oninput = () => {
    value.value = slider.valueAsNumber.toFixed(3);
    apply(slider.valueAsNumber);
  };
  footer.replaceChildren(label, slider, value);
}
