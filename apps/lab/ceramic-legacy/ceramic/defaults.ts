import { ceramicLightDefaults } from "./interaction";
import defaults from "./defaults.json" with { type: "json" };

/** Tuned defaults based on the GPU Surfaces story. */
export const ceramicDefaults = Object.freeze({
  ...defaults,
  light: ceramicLightDefaults,
});
