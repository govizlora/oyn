import type { Insets } from "@oyn/core";
import { ceramicDefaults } from "./defaults.js";

const property = "--oyn-elevation";
const registered = new WeakSet<Document>();

function elevationStyle(element: HTMLElement) {
  const doc = element.ownerDocument;
  const view = doc.defaultView!;
  if (!registered.has(doc)) {
    try {
      view.CSS.registerProperty({
        name: property,
        syntax: "<length>",
        inherits: false,
        initialValue: ceramicDefaults.initialElevation + "px",
      });
    } catch (error) {
      if ((error as DOMException).name !== "InvalidModificationError")
        throw error;
    }
    registered.add(doc);
  }
  return view.getComputedStyle(element);
}

export type Outline = { start: number; end: number; radius: number };

export function ceramicGeometry() {
  let reservation: number | undefined;
  const shape: Outline = { start: 0, end: 0, radius: 0 };
  return {
    get reservation() {
      return reservation ?? ceramicDefaults.initialElevation;
    },
    bind(element: HTMLElement) {
      const style = elevationStyle(element);
      const elevation = () => parseFloat(style.getPropertyValue(property));
      reservation ??= Math.max(0, elevation());
      return {
        elevation,
        measure() {
          const vertical =
            style.getPropertyValue("--oyn-ceramic-join-axis").trim() === "y";
          const reverse = !vertical && style.direction === "rtl";
          // Signed edges select the join axis in WGSL: +X or -Y.
          const axis = vertical ? -1 : 1;
          const edge = (side: string) =>
            style.getPropertyValue("--oyn-ceramic-join-" + side).trim() === "1"
              ? axis
              : 0;
          shape.start = edge(reverse ? "end" : "start");
          shape.end = edge(reverse ? "start" : "end");
          shape.radius =
            parseFloat(
              shape.start
                ? style.borderBottomRightRadius
                : style.borderTopLeftRadius,
            ) || 0;
          return shape;
        },
      };
    },
    clip(pad: Insets) {
      const { start, end } = shape;
      if (!start && !end) return pad;
      return start < 0 || end < 0
        ? { x: pad.x, y: start ? 0 : pad.y, bottom: end ? 0 : pad.y }
        : { x: start ? 0 : pad.x, y: pad.y, right: end ? 0 : pad.x };
    },
  };
}
