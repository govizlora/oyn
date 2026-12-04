import button from "../../registry/ceramic/button-defaults.json";
import material from "../../packages/materials/src/ceramic/defaults.json";

const { elevation, ...finish } = material;
export const initialSettings = { ...button, finish };
export type Settings = typeof initialSettings;
type Dial = readonly [label: string, min: number, max: number, step: number];
export const dials = {
  behavior: {
    height: ["Height (px)", 0, 24, 0.25],
    selectedRatio: ["Selected height ratio", 0, 1, 0.01],
    hoverLift: ["Hover and focus lift", 0, 32, 0.25],
    pressedHeight: ["Pressed height", -16, 16, 0.25],
    ghostSelectedHeight: ["Selected ghost depth", -16, 0, 0.1],
    ghostPressedHeight: ["Pressed ghost depth", -16, 0, 0.25],
    duration: ["Travel time (ms)", 0, 600, 1],
  },
  primaryFinish: {
    shadowStrength: ["Primary cast shadow", 0, 1, 0.005],
    contactShadowStrength: ["Primary contact shadow", 0, 1, 0.001],
  },
  finish: {
    shadowDirectionScale: ["Shadow movement", 0, 16, 0.25],
    pointerGlowStrength: ["Reflection brightness", 0, 1, 0.005],
    pointerGlowRadius: ["Halo reach (px)", 1, 300, 1],
    lightZ: ["Reflection light height", 1, 160, 1],
    shadowLightHeight: ["Shadow light height", 128, 960, 1],
    shadowLightSize: ["Shadow light size", 0, 600, 1],
    shadowStrength: ["Cast shadow", 0, 1, 0.005],
    contactShadowStrength: ["Contact shadow", 0, 1, 0.001],
    lightRim: ["Soft rim & core width (px)", 0, 16, 0.25],
    lightReflectionStrength: ["Soft highlight", 0, 6, 0.05],
    lightReflectionSpread: ["Highlight spread", 0, 1, 0.01],
    lightEdgeShade: ["Back edge shade", 0, 1, 0.005],
    lightSurfaceTop: ["Face illumination", 0, 1, 0.005],
    lightSurfaceShade: ["Face shade", 0, 1, 0.001],
    rim: ["Glossy rim & core width (px)", 0, 20, 0.25],
    reflectionStrength: ["Reflection strength", 0, 4, 0.01],
    sharpness: ["Specular sharpness", 0.1, 6, 0.05],
    darkFrost: ["Backlight strength", 0, 0.25, 0.001],
    frostSpread: ["Backlight reach", 0, 2.5, 0.025],
  },
} as const satisfies { [G in keyof Settings]: Record<keyof Settings[G], Dial> };

export function validSettings(value: unknown): value is Settings {
  if (!value || typeof value !== "object") return false;
  return (Object.keys(dials) as (keyof Settings)[]).every((group) => {
    const fields = (value as Partial<Settings>)[group];
    return (
      fields &&
      Object.keys(fields).length === Object.keys(dials[group]).length &&
      Object.entries(dials[group]).every(([key, [, min, max]]) => {
        const n = (fields as Record<string, number>)[key];
        return Number.isFinite(n) && n >= min && n <= max;
      })
    );
  });
}
