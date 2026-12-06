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
    height: ["Resting elevation (px)", -64, 64, 0.25, "Zero is flush with the page. Positive values raise the button and negative values create a recess."],
    hoverLift: ["Hover and focus offset (px)", -64, 64, 0.25, "Added to the resting elevation on hover or keyboard focus. A negative offset lowers the button."],
    press: ["Press travel (px)", 0, 64, 0.25, "Distance a Primary or Secondary button drops from its height at the moment you press it."],
    ghostPress: ["Ghost press travel (px)", 0, 64, 0.25, "Distance a Ghost button drops when pressed. Side Nav items also use this distance."],
    duration: ["Hover and focus time (ms)", 0, 2000, 1, "Time to settle into or out of hover or keyboard focus. Press and release take effect immediately."],
  },
  surface: {
    rim: ["Raised shoulder width (px)", 0, 64, 0.25, "Distance from the outer edge to the gently curved face. This also caps the crown height. Zero flattens the crown.", "Surface shape"],
    insetWallWidth: ["Recess wall width (px)", 0, 64, 0.1, "Horizontal distance from the opening to the level floor. At the same depth, a wider wall slopes more gently.", "Surface shape"],
    faceGradient: ["Face gradient strength", -8, 8, 0.01, "Positive values brighten the side nearest the pointer. Negative values reverse the gradient. Zero removes it.", "Face shading"],
    lightZ: ["Main lamp height (px)", 0, 512, 1, "Height above the raised face or the recess opening. Lower it for more grazing light. The side diffuser stays low.", "Pointer lamp"],
    pointerGlowStrength: ["Pointer lamp brightness", 0, 16, 0.005, "Brightens the moving spot, its halo and the lit edge together. At zero the room can still reflect in the glaze.", "Pointer lamp"],
    pointerGlowRadius: ["Lamp radius (px)", 0, 640, 1, "Scales the bright core and both diffusers together. Set it to zero to remove the moving reflection.", "Pointer lamp"],
    pointerGlowSpread: ["Diffuser radius (× lamp radius)", 0, 12, 0.1, "Sets the halo radius relative to the lamp radius. The low edge light is twice as wide. Zero leaves the bright core.", "Pointer lamp"],
    reflectionStrength: ["Reflection intensity", 0, 16, 0.01, "Scales light from the pointer and the room reflected by the glaze, plus light scattered inside the ceramic.", "Glaze"],
    sharpness: ["Glaze polish", 0, 32, 0.01, "Higher values give a sharper reflection of the lamp. Lower values blur the reflection across the glaze.", "Glaze"],
    darkFrost: ["Ground glow brightness", 0, 2, 0.001, "Brightens the glow on the page outside a raised button while the pointer is over it.", "Ground glow"],
    frostSpread: ["Ground glow reach (× elevation)", 0, 4, 0.025, "Maximum distance the glow extends past the edge. At 4 px elevation, a value of 2 gives an 8 px reach.", "Ground glow"],
    shadowLightHeight: ["Shadow lamp height (px)", 0, 1000, 1, "Height above the page. The cast shadow fades as the lamp approaches the raised face and disappears at face height.", "Ground shadows"],
    shadowLightSize: ["Shadow lamp size (px)", 0, 1024, 1, "Increase the light source size to soften the cast shadow. Zero produces the sharpest edge.", "Ground shadows"],
    shadowDistanceLimit: ["Shadow lamp offset limit (px)", 0, 2048, 1, "Limits how far sideways the shadow lamp follows the pointer. Zero keeps the cast shadow centred beneath the button.", "Ground shadows"],
    shadowStrength: ["Cast shadow opacity", 0, 1, 0.005, "Darkens the projected shadow on the page. Zero removes it while preserving the contact shadow.", "Ground shadows"],
    contactShadowStrength: ["Contact shadow opacity", 0, 1, 0.001, "Darkens the page immediately around the base of a raised button. Its reach grows with elevation.", "Ground shadows"],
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
