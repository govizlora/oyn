import { legacySurfaceDials } from "./ceramic-legacy/surface-dials";
import type { initialSettings } from "./tuning-draft";

type CurrentSettings = typeof initialSettings;
type CurrentOnlyField = Exclude<keyof CurrentSettings["surface"], keyof typeof legacySurfaceDials>;
export type Settings = Omit<CurrentSettings, "surface"> & {
  surface: Omit<CurrentSettings["surface"], CurrentOnlyField> &
    Partial<Pick<CurrentSettings["surface"], CurrentOnlyField>>;
};
type DialGroup = "behavior" | "surface";
const keyLight = "Key light";
const edgeLight = "Edge light";
const shadowLight = "Shadow light";
export type Dial = readonly [label: string, min: number, max: number, step: number, description: string, category?: string];
const dials = {
  behavior: {
    height: ["Resting elevation (px)", -64, 64, 0.25, "Zero is flush with the page. Positive values raise the button and negative values create a recess."],
    hoverLift: ["Hover and focus offset (px)", -64, 64, 0.25, "Added to the resting elevation on hover or keyboard focus. A negative offset lowers the button."],
    press: ["Press travel (px)", 0, 64, 0.25, "Distance a Primary or Secondary button drops from its height at the moment you press it."],
    ghostPress: ["Ghost press travel (px)", 0, 64, 0.25, "Distance a Ghost button drops when pressed. Side Nav items also use this distance."],
    duration: ["Hover and focus time (ms)", 0, 2000, 1, "Time to settle into or out of hover or keyboard focus. Press and release take effect immediately."],
  },
  surface: {
    rim: ["Raised shoulder width (px)", 0, 64, 0.25, "Distance from the outer edge to the gently curved face. This also caps the crown height. Zero flattens the crown.", "Raised shape"],
    insetWallWidth: ["Recess wall width (px)", 0, 64, 0.1, "Horizontal distance from the opening to the level floor. At the same depth, a wider wall slopes more gently.", "Recess shape"],
    insetKeyOcclusion: ["Key light shadow", 0, 1, 0.01, "Controls how much the rim blocks the Key light on the walls and floor.", "Direct light shadows"],
    insetEdgeOcclusion: ["Edge light shadow", 0, 1, 0.01, "Controls how much the rim blocks the Edge light reflection.", "Direct light shadows"],
    insetAmbientOcclusion: ["Ambient occlusion", 0, 1, 0.01, "Darkens areas that see less sky. Zero removes this darkening.", "Ambient shadow"],
    lightZ: ["Key light height (px)", 0, 512, 1, "Height above the face or recess opening. Lower the Key light for a shallower angle.", keyLight],
    pointerGlowStrength: ["Pointer brightness", 0, 16, 0.005, "Scales the bright core, soft halo and edge glint together. At zero, only the Room light contributes to the glaze reflection.", "Pointer lights"],
    coreRadius: ["Bright core radius (px)", 0, 640, 0.01, "Radius of the bright emitter at the center of the Key light.", keyLight],
    mainDiffuserRadius: ["Soft halo radius (px)", 0, 4096, 1, "Radius of the soft emitter around the Key light’s bright core. Both share a height.", keyLight],
    sideDiffuserRadius: ["Edge light radius (px)", 0, 8192, 1, "Widen the Edge light to catch more distant curved edges. Zero turns it off.", edgeLight],
    sideLightHeight: ["Edge light height (px)", 0, 512, 1, "Height above the face or recess opening. Raise the Edge light to illuminate deeper walls.", edgeLight],
    roomLightStrength: ["Room light brightness", 0, 16, 0.01, "Brightens the fixed reflection along curved edges, including the side facing away from the pointer.", "Room light"],
    alongEdgeSpread: ["Along-edge spread (°)", 0, 45, 0.25, "Stretches Key light and Edge light reflections along sloping contours and softens their peaks. A level face keeps its round spot.", "Glaze finish"],
    sharpness: ["Glaze polish", 0, 32, 0.01, "Higher values sharpen Key light and Edge light reflections. Lower values soften them.", "Glaze finish"],
    darkFrost: ["Ground glow brightness", 0, 2, 0.001, "Brightens the glow on the page outside a raised button while the pointer is over it.", "Ground glow"],
    frostSpread: ["Ground glow reach (× elevation)", 0, 4, 0.025, "Maximum distance the glow extends past the edge. At 4 px elevation, a value of 2 gives an 8 px reach.", "Ground glow"],
    shadowLightHeight: ["Shadow light height (px)", 0, 1000, 1, "Height above the page. The cast shadow fades as the Shadow light approaches the face height.", shadowLight],
    shadowLightSize: ["Shadow light size (px)", 0, 1024, 1, "Increase the size of the Shadow light to soften the cast shadow.", shadowLight],
    shadowDistanceLimit: ["Shadow light offset limit (px)", 0, 2048, 1, "Limits how far the Shadow light follows the pointer sideways. Zero centers the shadow.", shadowLight],
    shadowStrength: ["Cast shadow opacity", 0, 1, 0.005, "Darkens the shadow projected by the Shadow light onto the page.", "Cast shadow"],
    contactShadowStrength: ["Contact shadow opacity", 0, 1, 0.001, "Darkens the page immediately around the base. Its reach grows with elevation.", "Contact shadow"],
  },
} as const satisfies { [G in DialGroup]: Record<keyof Settings[G], Dial> };

const legacyDials = { ...dials, surface: legacySurfaceDials };

type Control = { group: DialGroup; key: string; dial: Dial };
type FieldGroup = { title?: string; scope?: string; controls: Control[]; colors?: boolean };
export type TunerSection = { title: string; groups: FieldGroup[] };

function controls(group: DialGroup, fields: Record<string, Dial>): Control[] {
  return Object.entries(fields).map(([key, dial]) => ({ group, key, dial }));
}

const behavior: FieldGroup = { controls: controls("behavior", dials.behavior) };
const surfaceControls = controls("surface", dials.surface);
function fieldGroup(category: string, scope: string, title = category): FieldGroup {
  return { title, scope, controls: surfaceControls.filter(({ dial }) => dial[5] === category) };
}

export const tunerSections: TunerSection[] = [
  { title: "Shared light sources", groups: [
    fieldGroup("Pointer lights", "Key light and Edge light follow the pointer and share one brightness control."),
    fieldGroup(keyLight, "The bright spot and its soft halo reflect together.", `1 · ${keyLight}`),
    fieldGroup(edgeLight, "Lights the curved edge facing the pointer.", `2 · ${edgeLight}`),
    fieldGroup("Room light", "The room reflects in the glaze even when the pointer lights are off.", "3 · Room light"),
  ] },
  { title: "Shared ceramic material", groups: [
    { title: "Pigment", colors: true, controls: [] },
    fieldGroup("Glaze finish", "Applies to Key light and Edge light reflections. Room light keeps its fixed horizon profile."),
  ] },
  { title: "Raised · positive elevation", groups: [
    fieldGroup("Raised shape", "Controls the shoulder above the page."),
    fieldGroup(shadowLight, "Projects the cast shadow onto the page.", `4 · ${shadowLight}`),
    fieldGroup("Cast shadow", "Projected by the Shadow light."),
    fieldGroup("Contact shadow", "Follows the raised shape, independently of the light sources."),
    fieldGroup("Ground glow", "Follows the pointer beneath a hovered, raised surface. The glow appears on the page."),
  ] },
  { title: "Recessed · negative elevation", groups: [
    fieldGroup("Recess shape", "Sets the slope between the opening and the floor."),
    fieldGroup("Direct light shadows", "Move the pointer to see where the rim blocks each lamp."),
    fieldGroup("Ambient shadow", "Depends on recess depth and distance to the rim."),
  ] },
  { title: "Button behavior", groups: [behavior] },
];

const legacyControls = controls("surface", legacyDials.surface);
export const legacyTunerSections: TunerSection[] = [
  { title: "Button behavior", groups: [{ ...behavior, colors: true }] },
  { title: "Ceramic Legacy", groups: [...new Set(legacyControls.map(({ dial }) => dial[5]))].map(title => ({
    title, controls: legacyControls.filter(({ dial }) => dial[5] === title),
  })) },
];

export function validSettings(value: unknown, legacy = false): value is Settings {
  if (!value || typeof value !== "object") return false;
  const { colors } = value as Partial<Settings>;
  if (!colors || ![colors.black, colors.white].every(color =>
    typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)
  ) || Object.keys(colors).length !== 2) return false;
  const schema = legacy ? legacyDials : dials;
  return (Object.keys(schema) as DialGroup[]).every((group) => {
    const fields = (value as Partial<Settings>)[group];
    return (
      fields &&
      Object.keys(fields).length === Object.keys(schema[group]).length &&
      Object.entries(schema[group]).every(([key, [, min, max]]) => {
        const n = (fields as Record<string, number>)[key];
        return Number.isFinite(n) && n >= min && n <= max;
      })
    );
  });
}
