import { createParameters, type SurfaceColors } from "@oyn/core";
import { ceramicDefaults } from "./defaults.js";
import type { Outline } from "./geometry.js";
import type { Lighting } from "./lighting.js";
import type { CeramicSettings } from "./parameters.js";

export const ceramicUniformsWGSL = /* wgsl */ `
struct CeramicOptics {
  lamp: vec2f, ground: vec2f,
  elevation: f32, hovered: f32, wallPosition: f32, radius: f32,
  pigment: vec4f,
  joins: vec2f, darkMode: f32, wallEnabled: f32,
  shadow: vec4f,
  radii: vec3f, hoverKeyScale: f32,
  rim: f32, raisedFill: f32, recessedFill: f32, brightness: f32,
  keyHeight: f32, edgeHeight: f32, power: f32, roomStrength: f32,
  shadowLimit: f32, frostSpread: f32, frost: f32, wallWidth: f32,
}
@group(0) @binding(1) var<uniform> material: CeramicOptics;
`;

// Keep configuration contiguous so replacing it cannot overwrite live samples.
function finish(s: CeramicSettings) {
  return [
    Number(s.wallLight),
    s.shadowLightHeight, s.shadowLightSize, s.shadowStrength, s.contactShadowStrength,
    s.sideDiffuserRadius, s.mainDiffuserRadius, s.coreRadius, s.hoverKeyLightScale,
    s.rim, s.raisedDirectionalShading, s.recessedDirectionalShading, s.elevationBrightness,
    s.lightZ, s.sideLightHeight, s.pointerGlowStrength, s.roomLightStrength,
    s.shadowDistanceLimit, s.frostSpread, s.darkFrost, s.insetWallWidth,
  ];
}

export function ceramicUniforms(settings: CeramicSettings) {
  const live = Array<number>(15).fill(0);
  live[4] = ceramicDefaults.initialElevation;
  const offset = live.length;
  const parameters = createParameters([...live, ...finish(settings)]);
  const sample = parameters.writeSample;
  return {
    parameters: parameters.view,
    configure(next: CeramicSettings) {
      finish(next).forEach((value, i) => parameters.set(offset + i, value));
    },
    wall(position: number) {
      parameters.set(6, position);
    },
    measure(colors: SurfaceColors, { radius, start, end }: Outline) {
      sample(7, radius);
      colors.rgba.forEach((value, i) => sample(8 + i, value));
      sample(12, start);
      sample(13, end);
      sample(14, Number(colors.scheme === "dark"));
    },
    frame(elevation: number, { main, ground, hovered }: Lighting) {
      sample(0, main.x);
      sample(1, main.y);
      if (hovered) {
        sample(2, ground.x);
        sample(3, ground.y);
      }
      sample(4, elevation);
      sample(5, Number(hovered));
    },
  };
}
