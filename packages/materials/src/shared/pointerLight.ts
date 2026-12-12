import type { Parameters, SurfaceBindingContext, SurfaceFrame } from "@oyn/core";

export function pointerLight(
  { element, inputs, requestDraw, signal }: SurfaceBindingContext,
  parameters: Parameters,
  offset: number,
) {
  const off = inputs.pointer.subscribe(requestDraw);
  signal.addEventListener("abort", off, { once: true });
  return (frame: SurfaceFrame, padding: number) => {
    const s = inputs.pointer.getSnapshot();
    const scale = Math.max(
      1,
      element.ownerDocument.documentElement.clientWidth,
    );
    const point = frame.toLocal(
      s.position && s.inside && s.visible && s.focused
        ? s.position
        : { x: scale * 0.26, y: -scale * 0.32 },
    );
    parameters.writeSample(offset, point.x - padding);
    parameters.writeSample(offset + 1, point.y - padding);
    parameters.writeSample(offset + 2, scale * 0.48);
  };
}
