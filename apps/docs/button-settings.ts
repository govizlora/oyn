import button from "../../registry/ceramic/button-defaults.json";
import material from "../../packages/materials/src/ceramic/defaults.json";

const { elevation, ...surface } = material;
export const initialSettings = { ...button, surface };
export type Settings = typeof initialSettings;
const sectionTitles = {
  behavior: "Button behavior",
  surface: "Ceramic material",
} as const satisfies Record<keyof Settings, string>;
type Dial = readonly [label: string, min: number, max: number, step: number, description: string, category?: string];
const dials = {
  behavior: {
    height: ["Height (px)", -64, 64, 0.25, "Sets the resting height. Negative values recess the face."],
    hoverLift: ["Hover and focus lift", -64, 64, 0.25, "Changes the height on hover or keyboard focus. Negative values lower the face."],
    press: ["Press (px)", 0, 64, 0.25, "How far the button moves down from its current height when pressed."],
    ghostPress: ["Ghost press (px)", 0, 64, 0.25, "How far a Ghost button moves down from its current height when pressed."],
    duration: ["Transition duration (ms)", 0, 2000, 1, "How long the button takes to move into or out of its hover or keyboard-focus position."],
  },
  surface: {
    insetWallWidth: ["Wall width (px)", 0, 64, 0.1, "Sets the horizontal distance from the opening to the flat floor. A deeper press steepens the wall within this width.", "Recess shape"],
    faceGradient: ["Directional gradient", -8, 8, 0.01, "Brightens the side facing the light and shades the opposite side. Zero turns it off. Negative values swap the two sides.", "Face gradient"],
    lightZ: ["Reflection light height", 0, 512, 1, "How high the light sits above the face. Raise it to make the light fall more directly from above.", "Light source"],
    pointerGlowStrength: ["Reflection brightness", 0, 16, 0.005, "Brightens the spot and halo reflected on a face. Values above 1 can shine brighter than white in HDR.", "Reflections"],
    pointerGlowRadius: ["Lamp radius (px)", 0, 640, 1, "Sets the size of the light reflected across the surface.", "Reflections"],
    pointerGlowSpread: ["Diffuser spread", 0, 12, 0.1, "Widens the soft light around the bright spot.", "Reflections"],
    rim: ["Bevel width (px)", 0, 64, 0.25, "Sets how far the curved edge extends into the face.", "Reflections"],
    reflectionStrength: ["Reflection strength", 0, 16, 0.01, "Brightens reflections on a button, including the glint along its edge.", "Reflections"],
    sharpness: ["Specular sharpness", 0, 32, 0.01, "Concentrates the reflection into a smaller spot and a narrower glint along the edge.", "Reflections"],
    darkFrost: ["Backlight strength", 0, 2, 0.001, "Brightens the glow on the page around a raised button when the pointer is over it.", "Reflections"],
    frostSpread: ["Backlight reach", 0, 4, 0.025, "How far the glow reaches beyond a raised button. The reach grows with the height of the button.", "Reflections"],
    shadowDistanceLimit: ["Shadow distance limit (px)", 0, 2048, 1, "Limits how far the light can move sideways when casting a shadow. Raise it to let the shadow keep moving as the pointer gets farther away.", "Shadows"],
    shadowLightHeight: ["Shadow light height", 0, 1000, 1, "How high the light casting the shadow sits. At or below the face, only the contact shadow remains.", "Shadows"],
    shadowLightSize: ["Shadow light size", 0, 1024, 1, "How wide the light casting the shadow is. A wider light makes the shadow edges softer.", "Shadows"],
    shadowStrength: ["Cast shadow", 0, 1, 0.005, "Darkens the shadow a raised button casts.", "Shadows"],
    contactShadowStrength: ["Contact shadow", 0, 1, 0.001, "Darkens the narrow shadow just under a raised edge.", "Shadows"],
  },
} as const satisfies { [G in keyof Settings]: Record<keyof Settings[G], Dial> };

export const tunerSections = (Object.keys(dials) as (keyof Settings)[]).map(group => ({
  title: sectionTitles[group],
  controls: Object.entries(dials[group]).map(([key, dial]: [string, Dial]) => ({ group, key, dial })),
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
