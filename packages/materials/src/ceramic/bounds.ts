import type { CeramicSettings } from "./parameters.js";
import { SHADOW } from "./optics.js";
import defaults from "./defaults.json" with { type: "json" };

const shadowKeys = [
  "shadowLightHeight",
  "shadowLightSize",
  "shadowStrength",
  "contactShadowStrength",
  "shadowDistanceLimit",
] as const;
const receiverKeys = [
  ...shadowKeys,
  "maxElevation",
  "darkFrost",
  "frostSpread",
] as const;
type Receiver = Pick<CeramicSettings, (typeof receiverKeys)[number]>;

export function boundsChanged(a: Receiver, b: Receiver) {
  return receiverKeys.some((key) => a[key] !== b[key]);
}

/** Bound each shadow contribution to 0.0005 alpha, plus two CSS px for AA. */
export function shadowBounds(
  width: number,
  height: number,
  elevation: number,
  settings: Pick<Receiver, (typeof shadowKeys)[number]> = defaults,
) {
  const lightHeight = Math.fround(settings.shadowLightHeight);
  const lightSize = Math.fround(settings.shadowLightSize);
  const strength = Math.fround(settings.shadowStrength);
  const contact = Math.fround(settings.contactShadowStrength);
  const distanceLimit = Math.fround(settings.shadowDistanceLimit);
  if (!elevation) return { x: 2, y: 2 };
  // A reservation covers every animated height up to elevation.
  const ratio =
    lightHeight > 0
      ? elevation / Math.max(elevation, lightHeight - elevation)
      : 0;
  const epsilon = 0.0005;
  const tail =
    Math.max(lightSize * ratio * 0.5, SHADOW.minSigma) *
    Math.sqrt(2 * Math.max(0, Math.log(Math.max(1, strength / epsilon))));
  // min(height, 1) conservatively bounds relief coverage. Do not attenuate by
  // global cast strength: the shader's local projected coverage may be zero.
  const aoStrength = contact * Math.min(elevation, 1);
  const ao =
    Math.max(0.0001, elevation * SHADOW.aoFalloff) *
    Math.max(0, Math.log(Math.max(1, aoStrength / epsilon)));
  const extent = (size: number) =>
    Math.ceil(
      Math.max(
        strength > epsilon ? (distanceLimit + size / 2) * ratio + tail : 0,
        ao,
      ) + 2,
    );
  return { x: extent(width), y: extent(height) };
}

export function receiverBounds(
  w: number,
  h: number,
  reservation: number,
  settings: Receiver,
) {
  const height = Math.max(reservation, settings.maxElevation);
  const pad = shadowBounds(w, h, height, settings);
  const reach =
    settings.darkFrost > 0 ? Math.ceil(height * settings.frostSpread) : 0;
  return { x: Math.max(pad.x, reach), y: Math.max(pad.y, reach) };
}
