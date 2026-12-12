import type { Point, SurfaceBindingContext, SurfaceFrame } from "@oyn/core";

/** Ceramic policy, not a Surface input default. Positions are viewport CSS pixels. */
export type CeramicLight = Readonly<{
  source?: "pointer" | "fixed";
  position?: Point;
  onLeave?: "hold" | "return";
  onBlur?: "hold" | "return";
  onHidden?: "hold" | "return";
}>;
/** Explicit public defaults; omission and explicit undefined have the same meaning. */
export const ceramicLightDefaults = Object.freeze({
  source: "pointer",
  position: Object.freeze({ x: 100, y: 100 }),
  onLeave: "hold",
  onBlur: "hold",
  onHidden: "hold",
} satisfies Required<CeramicLight>);
export function resolveLight(light?: CeramicLight) {
  if (!light) return ceramicLightDefaults;
  if (
    light.source !== undefined &&
    !["pointer", "fixed"].includes(light.source)
  )
    throw Error("Invalid Ceramic light source.");
  for (const policy of [light.onLeave, light.onBlur, light.onHidden])
    if (policy !== undefined && policy !== "hold" && policy !== "return")
      throw Error("Invalid Ceramic light policy.");
  if (
    light.position &&
    ![light.position.x, light.position.y].every(
      (v) => Number.isFinite(v) && Number.isFinite(Math.fround(v)),
    )
  )
    throw Error("Invalid Ceramic light position.");
  return {
    source: light.source ?? ceramicLightDefaults.source,
    position: light.position
      ? { ...light.position }
      : ceramicLightDefaults.position,
    onLeave: light.onLeave ?? ceramicLightDefaults.onLeave,
    onBlur: light.onBlur ?? ceramicLightDefaults.onBlur,
    onHidden: light.onHidden ?? ceramicLightDefaults.onHidden,
  };
}

export function sameLight(
  a: Required<CeramicLight>,
  b: Required<CeramicLight>,
) {
  return (
    a.source === b.source &&
    a.position.x === b.position.x &&
    a.position.y === b.position.y &&
    a.onLeave === b.onLeave &&
    a.onBlur === b.onBlur &&
    a.onHidden === b.onHidden
  );
}

export type Lighting = { main: Point; ground: Point; hovered: boolean };

export function bindLighting(
  context: SurfaceBindingContext,
  getLight: () => Required<CeramicLight>,
) {
  const receiverLit = (p = context.inputs.pointer.getSnapshot()) => {
    return !!(
      p.inside &&
      p.focused &&
      p.visible &&
      context.element.matches(":hover")
    );
  };
  let lastLit = false;
  const unsubscribe = context.inputs.pointer.subscribe(() => {
    if (getLight().source !== "fixed" || receiverLit() || lastLit)
      context.requestDraw();
  });
  context.signal.addEventListener("abort", unsubscribe, { once: true });
  return (frame: SurfaceFrame): Lighting => {
    const config = getLight();
    const pointer = context.inputs.pointer.getSnapshot();
    const returning =
      (!pointer.inside && config.onLeave === "return") ||
      (!pointer.focused && config.onBlur === "return") ||
      (!pointer.visible && config.onHidden === "return");
    const point =
      config.source === "fixed" || returning
        ? config.position
        : (pointer.position ?? config.position);
    const local = frame.toLocal(point);
    lastLit = !!pointer.position && receiverLit(pointer);
    // Main-light hold/fixed policy does not pin the virtual lamp under the card.
    const lamp =
      lastLit && pointer.position && point !== pointer.position
        ? frame.toLocal(pointer.position)
        : local;
    return { main: local, ground: lamp, hovered: lastLit };
  };
}
