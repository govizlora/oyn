import { validSettings, type Settings } from "./button-settings";
import button from "../../registry/ceramic/button-defaults.json";
import material from "../../packages/materials/src/ceramic/defaults.json";

const { elevation, ...surface } = material;
export const initialSettings = { ...button, surface };

export function restoreSettings(draft: unknown, legacy = false): Settings | undefined {
  if (validSettings(draft, legacy)) return draft;
  if (legacy || !draft || typeof draft !== "object" || !("surface" in draft)) return;
  const surface = draft.surface;
  if (!surface || typeof surface !== "object") return;
  const { reflectionStrength = 1, scatteringStrength: _removed, ...saved } = surface as Record<string, number>;
  const defaults = {
    roomLightStrength: reflectionStrength,
    insetKeyOcclusion: material.insetKeyOcclusion,
    insetEdgeOcclusion: material.insetEdgeOcclusion,
    insetAmbientOcclusion: material.insetAmbientOcclusion,
  };
  if (!("pointerGlowRadius" in surface)) {
    const restored = { ...draft, surface: { ...defaults, alongEdgeSpread: material.alongEdgeSpread, ...saved } };
    return validSettings(restored) ? restored : undefined;
  }
  const { pointerGlowRadius, pointerGlowSpread, sideDiffuserScale = 6, faceGradient, ...retained } =
    saved;
  const mainDiffuserRadius = pointerGlowRadius * pointerGlowSpread;
  const restored = { ...draft, surface: { ...defaults, ...retained, alongEdgeSpread: material.alongEdgeSpread, coreRadius: 0.76 * pointerGlowRadius,
    mainDiffuserRadius, sideDiffuserRadius: mainDiffuserRadius * sideDiffuserScale, sideLightHeight: 2 } };
  if (validSettings(restored)) return restored;
}
