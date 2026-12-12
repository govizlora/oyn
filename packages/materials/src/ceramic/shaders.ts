import { ceramicUniformsWGSL } from "./uniforms.js";
import { groundFrostWGSL } from "./optics.js";
import { insetSurfaceWGSL } from "./inset.js";
import { frameWGSL } from "../shared/frame.js";
import { geometryWGSL } from "./effects/geometry.js";
import { shadowWGSL } from "./effects/shadow.js";
import { ceramicLightingWGSL } from "./effects/ceramic-lighting.js";
import { ceramicGeometryWGSL } from "./effects/ceramic-geometry.js";
import { joinedGeometryWGSL } from "./effects/joined-geometry.js";
export const ceramicWGSL = /* wgsl */ `
${frameWGSL}
${geometryWGSL}
${ceramicUniformsWGSL}
${ceramicGeometryWGSL}
${ceramicLightingWGSL}
${joinedGeometryWGSL}
${shadowWGSL}
${insetSurfaceWGSL}
${groundFrostWGSL}

fn ceramicGeometry(in: VertexOut) -> CeramicGeometry {
  let halfSize = in.card.zw * 0.5f;
  return roundedCeramicGeometry(in.local - halfSize, ceramicOutline(halfSize),
                                material.rim, material.elevation, in.card.xy + halfSize);
}

fn applyElevationBrightness(face: vec4f, coverage: f32) -> vec4f {
  let height = material.elevation;
  let relief = select(height, max(-height, 0.0f), material.darkMode > 0.0f);
  let shift = clamp(relief * material.brightness, -1.0f, 1.0f);
  let endpoint = select(vec3f(0), max(face.rgb, vec3f(coverage)), shift > 0.0f);
  return vec4f(mix(face.rgb, endpoint, abs(shift)), mix(face.a, coverage, abs(shift)));
}

fn shadeReceiver(in: VertexOut) -> vec4f {
  let halfSize = in.card.zw * 0.5f;
  let p = in.local - halfSize;
  let delta = in.card.xy + halfSize - material.lamp;
  let shadow = ceramicShadow(p, delta, material.elevation, material.shadow, material.shadowLimit);
  let frost = groundFrost(p, geometryShadowDistance(p), material.elevation, material.frost * material.darkMode, material.frostSpread);
  return over(vec4f(frost), shadow);
}

@fragment fn surface(in: VertexOut) -> @location(0) vec4f {
  let joined = any(material.joins != vec2f(0));
  if (material.elevation < 0.0f) {
    let section = insetCeramicSection(in);
    var inset = insetCeramic(in, section, material, vec2f(0));
    if (joined) {
      inset = shadeCeramicGroove(inset, ceramicGeometry(in), in, section);
    }
    return applyElevationBrightness(inset, section.mask);
  }

  let g = ceramicGeometry(in);
  if (g.coverage == 0.0f) { return shadeReceiver(in); }

  var face = lightCeramic(material, g);
  if (joined) { face = shadeCeramicGroove(face, g, in, InsetSection()); }
  face = applyElevationBrightness(face, g.coverage);
  // Even clear pigment occludes its own shadow inside the silhouette.
  if (g.coverage >= 1.0f) { return face; }
  return face + shadeReceiver(in) * (1.0f - max(g.coverage, face.a));
}
`;
