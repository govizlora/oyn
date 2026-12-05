import button from "../../registry/ceramic/button-defaults.json";
import material from "../../packages/materials/src/ceramic/defaults.json";

const { elevation, ...finish } = material;
export const initialSettings = { ...button, finish };
export type Settings = typeof initialSettings;
const sections = [
  "Height, depth & motion",
  "Shared light source",
  "Matte finish",
  "Glossy finish",
  "Shadows · light mode",
] as const;
type Section = (typeof sections)[number];
type Dial = readonly [label: string, min: number, max: number, step: number, description: string, section: Section];
const dials = {
  behavior: {
    height: ["Height (px)", 0, 24, 0.25, "How far a raised button sits above the page at rest.", "Height, depth & motion"],
    selectedRatio: ["Selected height ratio", 0, 1, 0.01, "How much of its resting height a selected button keeps. At 0.5 it sits half as high.", "Height, depth & motion"],
    hoverLift: ["Hover and focus lift", 0, 32, 0.25, "How much farther a raised button lifts when you hover over it or focus it with the keyboard.", "Height, depth & motion"],
    pressedHeight: ["Pressed height", -16, 16, 0.25, "Where a raised button sits while held down. Zero is flush with the page. Negative values sink into it.", "Height, depth & motion"],
    ghostSelectedHeight: ["Selected ghost depth", -16, 0, 0.1, "How deep a selected Ghost button sits at rest. More negative values make a deeper recess.", "Height, depth & motion"],
    ghostPressedHeight: ["Pressed ghost depth", -16, -0.25, 0.25, "How deep a Ghost button sinks while held down. More negative values press it farther in.", "Height, depth & motion"],
    duration: ["Hover and focus travel (ms)", 0, 600, 1, "How long the button takes to move into or out of its hover or keyboard-focus position.", "Height, depth & motion"],
  },
  primaryFinish: {
    shadowStrength: ["Primary cast shadow", 0, 1, 0.005, "Darkens the shadow a raised Primary button casts onto the page in light mode.", "Shadows · light mode"],
    contactShadowStrength: ["Primary contact shadow", 0, 1, 0.001, "Darkens the narrow shadow just beneath the edge of a raised Primary button in light mode.", "Shadows · light mode"],
  },
  finish: {
    shadowDirectionScale: ["Shadow movement", 0, 16, 0.25, "How far the cast shadow shifts as the light moves sideways. At zero it stays under the button.", "Shadows · light mode"],
    pointerGlowStrength: ["Reflection brightness", 0, 4, 0.005, "Brightens the spot and halo reflected on a glossy face. Values above 1 can shine brighter than white in HDR.", "Glossy finish"],
    pointerGlowRadius: ["Halo reach (px)", 1, 300, 1, "How far the softer glow spreads around the bright spot on a glossy face.", "Glossy finish"],
    lightZ: ["Reflection light height", 1, 160, 1, "How high the light sits above the face. Raise it to make the light fall more directly from above.", "Shared light source"],
    shadowLightHeight: ["Shadow light height", 128, 960, 1, "How high the light casting the shadow sits. Raise it to draw the shadow closer to the button.", "Shadows · light mode"],
    shadowLightSize: ["Shadow light size", 0, 600, 1, "How wide the light casting the shadow is. A wider light makes the shadow edges softer.", "Shadows · light mode"],
    shadowStrength: ["Cast shadow", 0, 1, 0.005, "Darkens the shadow a raised button casts in light mode. Primary has its own setting.", "Shadows · light mode"],
    contactShadowStrength: ["Contact shadow", 0, 1, 0.001, "Darkens the narrow shadow just under a raised edge in light mode. Primary has its own setting.", "Shadows · light mode"],
    lightRim: ["Matte rim width (px)", 0, 16, 0.25, "How wide the sloping edge of a raised matte button appears.", "Matte finish"],
    lightReflectionStrength: ["Matte highlight", 0, 6, 0.05, "Brightens the edge of a raised matte button on the side facing the light.", "Matte finish"],
    lightReflectionSpread: ["Highlight spread", 0, 1, 0.01, "Spreads the highlight farther around the rim of a raised matte button.", "Matte finish"],
    lightEdgeShade: ["Back edge shade", 0, 1, 0.005, "Darkens the narrow edge of a raised matte button on the side facing away from the light.", "Matte finish"],
    lightSurfaceTop: ["Face illumination", 0, 1, 0.005, "Lightens the side of a matte face that faces the light, even when its base color is transparent.", "Matte finish"],
    lightSurfaceShade: ["Face shade", 0, 1, 0.001, "Darkens the side of a matte face that faces away from the light, even when its base color is transparent.", "Matte finish"],
    rim: ["Glossy rim & core width (px)", 0, 20, 0.25, "Widens both the glossy bevel and the bright center of the reflection on its face.", "Glossy finish"],
    reflectionStrength: ["Reflection strength", 0, 4, 0.01, "Brightens reflections on a glossy button, including the glint along its edge.", "Glossy finish"],
    sharpness: ["Specular sharpness", 0.1, 6, 0.05, "Concentrates the glossy reflection into a smaller spot and a narrower glint along the edge.", "Glossy finish"],
    darkFrost: ["Backlight strength", 0, 0.25, 0.001, "Brightens the glow on the page around a raised glossy button when the pointer is over it.", "Glossy finish"],
    frostSpread: ["Backlight reach", 0, 2.5, 0.025, "How far the glow reaches beyond a raised glossy button. The reach grows with the height of the button.", "Glossy finish"],
  },
} as const satisfies { [G in keyof Settings]: Record<keyof Settings[G], Dial> };

const controls = (Object.keys(dials) as (keyof Settings)[]).flatMap(group =>
  Object.entries(dials[group]).map(([key, dial]) => ({ group, key, dial })),
);

export const tunerSections = sections.map(title => ({
  title,
  controls: controls.filter(({ dial }) => dial[5] === title),
}));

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
