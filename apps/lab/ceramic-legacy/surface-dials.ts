import type defaults from "./ceramic/defaults.json";
import type { Dial } from "../button-settings";

export const legacySurfaceDials = {
  insetWallWidth: ["Wall width (px)", 0, 64, 0.1, "Sets the horizontal distance from the opening to the flat floor. A deeper press steepens the wall within this width.", "Recess shape"],
  faceGradient: ["Directional gradient", -8, 8, 0.01, "Brightens the side facing the light and shades the opposite side. Zero turns it off. Negative values swap the two sides.", "Face gradient"],
  lightZ: ["Reflection light height", 0, 512, 1, "How high the light sits above the face. Raise it to make the light fall more directly from above.", "Light source"],
  pointerGlowStrength: ["Reflection brightness", 0, 16, 0.005, "Brightens the spot and halo reflected on a face. Values above 1 can shine brighter than white in HDR.", "Reflections"],
  pointerGlowRadius: ["Halo reach (px)", 0, 640, 1, "How far the softer glow spreads around the bright spot on a face.", "Reflections"],
  rim: ["Rim & core width (px)", 0, 64, 0.25, "Widens both the bevel and the bright center of the reflection on its face.", "Reflections"],
  reflectionStrength: ["Reflection strength", 0, 16, 0.01, "Brightens reflections on a button, including the glint along its edge.", "Reflections"],
  sharpness: ["Specular sharpness", 0, 32, 0.01, "Concentrates the reflection into a smaller spot and a narrower glint along the edge.", "Reflections"],
  darkFrost: ["Backlight strength", 0, 2, 0.001, "Brightens the glow on the page around a raised button when the pointer is over it.", "Reflections"],
  frostSpread: ["Backlight reach", 0, 4, 0.025, "How far the glow reaches beyond a raised button. The reach grows with the height of the button.", "Reflections"],
  shadowDistanceLimit: ["Shadow distance limit (px)", 0, 2048, 1, "Limits how far the light can move sideways when casting a shadow. Raise it to let the shadow keep moving as the pointer gets farther away.", "Shadows"],
  shadowLightHeight: ["Shadow light height", 0, 1000, 1, "How high the light casting the shadow sits. At or below the face, only the contact shadow remains.", "Shadows"],
  shadowLightSize: ["Shadow light size", 0, 1024, 1, "How wide the light casting the shadow is. A wider light makes the shadow edges softer.", "Shadows"],
  shadowStrength: ["Cast shadow", 0, 1, 0.005, "Darkens the shadow a raised button casts.", "Shadows"],
  contactShadowStrength: ["Contact shadow", 0, 1, 0.001, "Darkens the narrow shadow just under a raised edge.", "Shadows"],
} as const satisfies Record<Exclude<keyof typeof defaults, "elevation">, Dial>;
