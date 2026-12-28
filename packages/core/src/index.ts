// Public entry point only. Internal modules import their dependencies directly.
export type {
  Material,
  MaterialInstance,
  MaterialUpdate,
  Insets,
  StaticData,
  SurfaceBinding,
  SurfaceBindingContext,
  SurfaceColors,
  SurfaceFrame,
} from "./types/material.ts";
export { createParameters, type Parameters, type ParameterView } from "./createParameters.ts";
export type {
  Point,
  PointerInput,
  PointerSnapshot,
  SurfaceInputs,
} from "./types/input.ts";
export { createEngine, type Engine } from "./engine.ts";
export { createSurface, type SurfaceOptions } from "./surface.ts";
export { bindMotion, type MotionNumber } from "./adapters/motion.ts";
