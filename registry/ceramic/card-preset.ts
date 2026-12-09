import type { CeramicOptions } from "@oyn/react";
import defaults from "./card-defaults.json";

export function useCardPreset() {
  return defaults as CeramicOptions;
}
