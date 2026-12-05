import type { CeramicLight } from "./interaction.js";
import { preferredColorScheme, type ColorScheme } from "./environment.js";
import { validateElevation } from "./bounds.js";
import { parseColor } from "../shared/color.js";
import { insetWallSlope } from "./inset.js";
import defaults from "./defaults.json" with { type: "json" };
export type CeramicFinish = "matte" | "glossy";

/**
 * Ceramic owns environment and lighting policy for each host.
 */
export type CeramicOptions = {
  /**
   * Analytic relief: positive raised, negative recessed, zero flat.
   * @defaultValue 16
   */
  elevation?: number;
  /** Enable a white light along the lower wall of a recessed surface. */
  wallLight?: boolean;
  /**
   * Projected-shadow light height; must exceed raised elevation.
   * @defaultValue 480
   */
  shadowLightHeight?: number;
  /**
   * Area-light size controlling shadow blur.
   * @defaultValue 240
   */
  shadowLightSize?: number;
  /**
   * Cast-shadow opacity in light environments only, in [0,1].
   * @defaultValue 0.09
   */
  shadowStrength?: number;
  /**
   * Contact-shadow opacity in light environments only, in [0,1].
   * @defaultValue 0.015
   */
  contactShadowStrength?: number;
  /**
   * Glossy edge width.
   * @defaultValue 6
   */
  rim?: number;
  /**
   * Surface-reflection light height, separate from shadow projection.
   * @defaultValue 24
   */
  lightZ?: number;
  /**
   * Glossy reflection intensity.
   * @defaultValue 1
   */
  reflectionStrength?: number;
  /**
   * Glossy specular sharpness multiplier.
   * @defaultValue 1
   */
  sharpness?: number;
  /** Glossy outer (Fresnel) reflection strength; defaults to reflectionStrength. */
  rimReflectionStrength?: number;
  /**
   * Matte edge width.
   * @defaultValue 3
   */
  lightRim?: number;
  /**
   * Matte highlight intensity.
   * @defaultValue 5
   */
  lightReflectionStrength?: number;
  /**
   * Matte highlight spread in [0,1].
   * @defaultValue 0.8
   */
  lightReflectionSpread?: number;
  /**
   * Matte backlit-edge shade in [0,1].
   * @defaultValue 0.025
   */
  lightEdgeShade?: number;
  /**
   * Glossy reflected light on the receiver outside a raised surface.
   * @defaultValue 0.025
   */
  darkFrost?: number;
  /** Outer glow reach in CSS pixels per pixel of positive elevation. */
  frostSpread?: number;
  /**
   * Matte surface illumination in [0,1].
   * @defaultValue 0.2
   */
  lightSurfaceTop?: number;
  /**
   * Matte surface shade in [0,1].
   * @defaultValue 0.012
   */
  lightSurfaceShade?: number;
  /** Enable the circular reflection and halo on glossy faces. Defaults to false. */
  pointerGlow?: boolean;
  /** Peak brightness of the face reflection. Values above 1 can exceed white in HDR. */
  pointerGlowStrength?: number;
  /** Radius of the pointer reflection in CSS pixels. */
  pointerGlowRadius?: number;
  /** Scales the lateral light offset used to project the cast shadow. Defaults to 6. */
  shadowDirectionScale?: number;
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
   * Surrounding environment, NOT the surface lighting model.
   * Explicit value wins; otherwise use the target's inherited CSS color-scheme,
   * then browser prefers-color-scheme when CSS is normal or allows both schemes.
   * Automatic selection follows CSS changes and browser preference changes.
   * Without a DOM target use browser preference; without a browser use light.
   * Dark disables cast and contact shadows, even with nonzero shadow strengths.
   */
  colorScheme?: ColorScheme;
  /** Light pigments default to matte and dark pigments to glossy. Transparent faces follow the environment. */
  finish?: CeramicFinish;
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

function automaticFinish(pigment: ReturnType<typeof parseColor>, scheme: ColorScheme): CeramicFinish {
  if (pigment[3] === 0) return scheme === "dark" ? "glossy" : "matte";
  const linear = (c: number) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  const luminance = 0.2126 * linear(pigment[0]) + 0.7152 * linear(pigment[1]) + 0.0722 * linear(pigment[2]);
  // Split at photographic middle gray in linear light.
  return luminance < 0.18 ? "glossy" : "matte";
}

export function ceramicFinish(options: CeramicOptions = {}) {
  const settings = { ...defaults };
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
    "lightReflectionSpread",
    "lightEdgeShade",
    "lightSurfaceTop",
    "lightSurfaceShade",
  ] as const) {
    if (settings[key] > 1) throw Error(`Ceramic ${key} must be in [0, 1].`);
  }
  if (
    settings.lightZ < 1 ||
    settings.shadowLightHeight <= 0 ||
    settings.sharpness <= 0
  )
    throw Error("Invalid Ceramic light height or sharpness.");
  const lightHeight = Math.fround(settings.shadowLightHeight);
  const validateSignedElevation = (value: number) => {
    if (!Number.isFinite(value) || !Number.isFinite(Math.fround(value)))
      throw Error("Ceramic elevation must be a finite f32.");
    if (value < 0 && !Number.isFinite(Math.fround(-value / insetWallSlope)))
      throw Error("Ceramic elevation exceeds optical parameter range.");
    validateElevation(Math.max(0, value), lightHeight);
  };
  validateSignedElevation(settings.elevation);
  const elevation = settings.elevation;
  if (options.maxElevation !== undefined)
    validateElevation(options.maxElevation, lightHeight);
  if (
    options.colorScheme !== undefined &&
    !["light", "dark"].includes(options.colorScheme)
  )
    throw Error("Invalid Ceramic colorScheme.");
  const environment = options.colorScheme ?? preferredColorScheme();
  const pigment = ceramicPigment(options.color, environment);
  const contactShade = options.surfaceContactShade ?? 0;
  if (!Number.isFinite(contactShade) || contactShade < 0 || contactShade > 1)
    throw Error("Ceramic surfaceContactShade must be in [0, 1].");
  const finish = options.finish ?? automaticFinish(pigment, environment);
  if (finish !== "matte" && finish !== "glossy") throw Error("Invalid Ceramic finish.");
  const glossy = finish === "glossy";
  const shadows = environment === "light";
  const rimStrength =
    options.rimReflectionStrength ?? settings.reflectionStrength;
  if (!Number.isFinite(Math.fround(rimStrength)) || rimStrength < 0)
    throw Error("Invalid Ceramic rimReflectionStrength.");
  if (options.pointerGlow !== undefined && typeof options.pointerGlow !== "boolean")
    throw Error("Ceramic pointerGlow must be a boolean.");
  const { pointerGlowStrength, pointerGlowRadius, shadowDirectionScale } = settings;
  if (!Number.isFinite(Math.fround(pointerGlowRadius)) || Math.fround(pointerGlowRadius) <= 0)
    throw Error("Ceramic pointerGlowRadius must be positive.");
  if (!Number.isFinite(shadowDirectionScale) || shadowDirectionScale < 0 || shadowDirectionScale > 16)
    throw Error("Ceramic shadowDirectionScale must be in [0, 16].");
  if (options.wallLight !== undefined && typeof options.wallLight !== "boolean")
    throw Error("Ceramic wallLight must be a boolean.");
  const values = [
    contactShade,
    elevation,
    glossy ? settings.rim : settings.lightRim,
    Number(environment === "dark"),
    ...pigment,
    Number(glossy),
    Number(!glossy),
    settings.frostSpread,
    shadowDirectionScale,
    lightHeight,
    settings.shadowLightSize,
    shadows ? settings.shadowStrength : 0,
    shadows ? settings.contactShadowStrength : 0,
    settings.lightZ,
    settings.reflectionStrength,
    settings.sharpness,
    settings.darkFrost,
    settings.lightReflectionStrength,
    settings.lightReflectionSpread,
    settings.lightEdgeShade,
    glossy && options.pointerGlow ? pointerGlowStrength : 0,
    settings.lightSurfaceTop,
    settings.lightSurfaceShade,
    pointerGlowRadius,
    rimStrength,
    Number(options.wallLight ?? false), 0, 0, 0,
  ];
  return {
    values,
    elevation,
    validateSignedElevation,
    shadows,
    finish,
    frostReachPerHeight:
      glossy && settings.darkFrost > 0 ? settings.frostSpread : 0,
  };
}
