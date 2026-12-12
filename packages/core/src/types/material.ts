import type { Point, SurfaceInputs } from "./input.js";
import type { ParameterView } from "../createParameters.js";

/** Left and top padding. Opposite edges mirror them unless specified. */
export type Insets = Readonly<{ x: number; y: number; right?: number; bottom?: number }>;
/** Immutable payload. The renderer owns its GPU copy and shares it by identity. */
export type StaticData = Readonly<{ bytes: Uint8Array<ArrayBuffer> }>;
export type SurfaceFrame = Readonly<{
  element: HTMLElement;
  width: number;
  height: number;
  toLocal(point: Point): Point;
}>;
export type SurfaceBinding = Readonly<{
  measure?(): void;
  /** Sample live inputs into the material's parameters before submission. */
  frame?(frame: SurfaceFrame): void;
  dispose?(): void;
}>;
export type SurfaceColors = Readonly<{
  scheme: "light" | "dark";
  rgba: readonly [number, number, number, number];
}>;
export type SurfaceBindingContext = Readonly<{
  element: HTMLElement;
  signal: AbortSignal;
  inputs: SurfaceInputs;
  readColors(): SurfaceColors;
  requestDraw(): void;
  requestMeasure(): void;
}>;
export type MaterialUpdate = "layout" | "draw" | void;
/** Stable definition. Creation and updates happen only after host binding/commit. */
export type Material<P> = Readonly<{
  create(props: Readonly<P>): MaterialInstance<P>;
}>;
/** One instance per host. Its parameters survive configuration and engine restarts. */
export type MaterialInstance<P = never> = {
  update?(props: Readonly<P>): MaterialUpdate;
  dispose?(): void;
  /** Optional per-target subscription/DOM lifecycle. Never runs during React render. */
  bind?(context: SurfaceBindingContext): SurfaceBinding;
  /** May switch with parameter notifications; keep the parameter block layout stable.
   * WGSL: vertex entry `vertex`, binding 0 canvas (CSS size: vec2f, pixel scale: vec2f,
   * content x/y/width/height: vec4f, HDR: f32), binding 1 material parameters. */
  shader: string;
  /** Optional immutable read-only storage at binding 2; never uploaded per frame. */
  data?: StaticData;
  /** Expose the read-only view; keep the writer inside the material. */
  readonly parameters: ParameterView;
  /** Fragment entry points, drawn in order. Empty means no presentation; the
   * binding stays alive. Notify parameters/requestDraw when drawability changes. */
  passes: readonly string[];
  /** Material-owned exterior padding in CSS pixels, measured per axis.
   * Return zero for effects contained within the element. */
  measurePadding(width: number, height: number): Insets;
};
