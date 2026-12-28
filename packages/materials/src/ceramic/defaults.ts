import { ceramicLightDefaults } from "./lighting.ts";
import defaults from "./finish-defaults.ts";

/** Tuned defaults based on the GPU Surfaces story. */
export const ceramicDefaults = Object.freeze({
  ...defaults,
  initialElevation: 8,
  light: ceramicLightDefaults,
});
