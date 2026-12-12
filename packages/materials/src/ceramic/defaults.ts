import { ceramicLightDefaults } from "./lighting.js";
import defaults from "./finish-defaults.js";

/** Tuned defaults based on the GPU Surfaces story. */
export const ceramicDefaults = Object.freeze({
  ...defaults,
  initialElevation: 8,
  light: ceramicLightDefaults,
});
