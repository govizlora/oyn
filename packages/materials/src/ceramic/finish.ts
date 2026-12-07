import type { CeramicLight } from "./interaction.js";
import { preferredColorScheme, type ColorScheme } from "./environment.js";
import { validateElevation } from "./bounds.js";
import { parseColor } from "../shared/color.js";
import defaults from "./defaults.json" with { type: "json" };
export type CeramicOptions = {
  /**
   * Analytic relief: positive raised, negative recessed, zero flat.
   * @defaultValue 16
   */
  elevation?: number;
  /** Enable a white light along the lower wall of a recessed surface. */
  wallLight?: boolean;
  /** Horizontal distance from the opening to the flat floor, in CSS pixels. */
  insetWallWidth?: number;
  /** Fraction of geometric light blockage applied inside a recess, in [0, 1]. */
  insetKeyOcclusion?: number;
  insetEdgeOcclusion?: number;
  insetAmbientOcclusion?: number;
  /**
   * Projected-shadow light height above the ground. At or below the face only contact shadow remains.
   * @defaultValue 128
   */
  shadowLightHeight?: number;
  /**
   * Area-light size controlling shadow blur.
   * @defaultValue 240
   */
  shadowLightSize?: number;
  /**
   * Cast-shadow opacity, in [0,1].
   * @defaultValue 0.09
   */
  shadowStrength?: number;
  /**
   * Contact-shadow opacity, in [0,1].
   * @defaultValue 0.015
   */
  contactShadowStrength?: number;
  /**
   * Edge width.
   * @defaultValue 7
   */
  rim?: number;
  /**
   * Surface-reflection light height, separate from shadow projection.
   * @defaultValue 48
   */
  lightZ?: number;
  /** Brightness of the fixed horizon reflected in the glaze. Defaults to 1. */
  roomLightStrength?: number;
  /**
   * Specular sharpness multiplier.
   * @defaultValue 0.65
   */
  sharpness?: number;
  /** Additional angular spread along a sloped contour, in degrees. */
  alongEdgeSpread?: number;
  /**
   * Reflected light on the receiver outside a raised surface.
   * @defaultValue 0.025
   */
  darkFrost?: number;
  /** Outer glow reach in CSS pixels per pixel of positive elevation. */
  frostSpread?: number;
  /** Effective emitter radii and side lamp height, all in CSS pixels. */
  coreRadius?: number;
  mainDiffuserRadius?: number;
  sideDiffuserRadius?: number;
  sideLightHeight?: number;
  /** @deprecated Use sideDiffuserRadius. Low side diffuser radius as a multiple of the main diffuser radius. */
  sideDiffuserScale?: number;
  /** Enable the circular reflection and halo on the face. Defaults to false. */
  pointerGlow?: boolean;
  /** Peak brightness of the face reflection. Values above 1 can exceed white in HDR. */
  pointerGlowStrength?: number;
  /** @deprecated Use coreRadius and the independent diffuser radii. */
  pointerGlowRadius?: number;
  /** @deprecated Use mainDiffuserRadius. Soft diffuser radius as a multiple of the lamp radius. */
  pointerGlowSpread?: number;
  /** Soft limit on horizontal light offset before shadow projection, in CSS pixels. */
  shadowDistanceLimit?: number;
  /** Pointer/fixed light-source policy, independent of environment and lighting. */
  light?: CeramicLight;
  /**
   * Optional sRGB pigment (#RGB, #RRGGBB or numeric rgb()). Use light-dark()
   * to select between two pigments. Defaults to transparent.
   */
  color?: string;
  /** Fraction of pigment brightness lost at the ground plane. Defaults to zero. */
  surfaceContactShade?: number;
  /**
   * Maximum raised elevation reserved for canvas padding; not a clamp or target.
   * Omission reserves initial elevation. Cannot shrink below initial height.
   */
  maxElevation?: number;
};

// Own caller-provided nested light policy at every public configuration boundary.
export function snapshotCeramicOptions<T extends CeramicOptions>(
  options: T,
): T {
  return {
    ...options,
    light: options.light
      ? {
          ...options.light,
          position: options.light.position
            ? { ...options.light.position }
            : undefined,
        }
      : undefined,
  };
}

function ceramicPigment(color: string | undefined, scheme: ColorScheme) {
  // A pigment can be a token or an rgb() call with its own commas.
  const pair = typeof color === "string" &&
    /^light-dark\(\s*([^(),\s]+(?:\([^()]*\))?)\s*,\s*([^(),\s]+(?:\([^()]*\))?)\s*\)$/i.exec(color.trim());
  if (!pair) return parseColor(color);
  const light = parseColor(pair[1]);
  const dark = parseColor(pair[2]);
  return scheme === "dark" ? dark : light;
}

export function ceramicFinish(options: CeramicOptions = {}, scheme = preferredColorScheme()) {
  const settings = { ...defaults };
  // Resolve the former coupled controls before applying explicit pixel overrides.
  const { pointerGlowRadius, pointerGlowSpread, sideDiffuserScale } = options;
  for (const [key, value] of Object.entries({ pointerGlowRadius, pointerGlowSpread, sideDiffuserScale })) {
    if (value !== undefined && (!Number.isFinite(value) || !Number.isFinite(Math.fround(value)) || value < 0))
      throw Error(`Invalid Ceramic ${key}.`);
  }
  if (pointerGlowRadius !== undefined || pointerGlowSpread !== undefined || sideDiffuserScale !== undefined) {
    const lamp = pointerGlowRadius ?? defaults.coreRadius / 0.76;
    const diffuser = lamp * (pointerGlowSpread ?? 6);
    settings.coreRadius = 0.76 * lamp;
    settings.mainDiffuserRadius = diffuser;
    settings.sideDiffuserRadius = diffuser * (sideDiffuserScale ?? 6);
  }
  for (const key of Object.keys(defaults) as (keyof typeof defaults)[]) {
    const value = options[key];
    if (value !== undefined) settings[key] = value;
  }
  for (const [name, value] of Object.entries(settings)) {
    if (
      !Number.isFinite(value) ||
      !Number.isFinite(Math.fround(value)) ||
      (value < 0 && name !== "elevation")
    )
      throw Error(`Invalid Ceramic ${name}.`);
  }
  for (const key of [
    "shadowStrength",
    "contactShadowStrength",
    "insetKeyOcclusion",
    "insetEdgeOcclusion",
    "insetAmbientOcclusion",
  ] as const) {
    if (settings[key] > 1) throw Error(`Ceramic ${key} must be in [0, 1].`);
  }
  if (settings.alongEdgeSpread > 45) throw Error("Ceramic alongEdgeSpread must be in [0, 45].");
  const lightHeight = Math.fround(settings.shadowLightHeight);
  const validateSignedElevation = (value: number) => {
    if (!Number.isFinite(value) || !Number.isFinite(Math.fround(value)))
      throw Error("Ceramic elevation must be a finite f32.");
  };
  validateSignedElevation(settings.elevation);
  const elevation = settings.elevation;
  if (options.maxElevation !== undefined)
    validateElevation(options.maxElevation);
  const pigment = ceramicPigment(options.color, scheme);
  const contactShade = options.surfaceContactShade ?? 0;
  if (!Number.isFinite(contactShade) || contactShade < 0 || contactShade > 1)
    throw Error("Ceramic surfaceContactShade must be in [0, 1].");
  if (options.pointerGlow !== undefined && typeof options.pointerGlow !== "boolean")
    throw Error("Ceramic pointerGlow must be a boolean.");

  if (options.wallLight !== undefined && typeof options.wallLight !== "boolean")
    throw Error("Ceramic wallLight must be a boolean.");
  const values = [
    contactShade,
    elevation,
    settings.rim,
    0,
    ...pigment,
    settings.shadowDistanceLimit,
    0,
    settings.frostSpread,
    0,
    lightHeight,
    settings.shadowLightSize,
    settings.shadowStrength,
    settings.contactShadowStrength,
    settings.lightZ,
    settings.roomLightStrength,
    settings.sharpness,
    settings.darkFrost,
    settings.sideLightHeight, settings.insetKeyOcclusion, settings.insetEdgeOcclusion,
    options.pointerGlow ? settings.pointerGlowStrength : 0,
    settings.sideDiffuserRadius,
    settings.mainDiffuserRadius,
    settings.coreRadius,
    (settings.alongEdgeSpread * Math.PI / 180) ** 2,
    Number(options.wallLight ?? false), 0, settings.insetWallWidth, settings.insetAmbientOcclusion,
  ];
  return {
    values,
    elevation,
    validateSignedElevation,
    frostReachPerHeight:
      settings.darkFrost > 0 ? settings.frostSpread : 0,
  };
}
