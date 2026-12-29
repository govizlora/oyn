import type { Material } from "@oyn/core";
import { createCeramicMaterial, type CeramicOptions } from "@oyn/react";

const keycapWGSL = /* wgsl */ `
fn keyOutline(halfSize: vec2f, t: f32) -> vec3f {
  let unit = min(halfSize.x, halfSize.y);
  return vec3f(halfSize - unit * 0.225 * t, mix(material.radius, unit * 0.35, t));
}

// Find the silhouette tangent seen from the receiver. For a linear taper,
// the derivative of distance / height changes sign at the foot's support line.
fn keyShadow(p: vec2f, halfSize: vec2f, delta: vec2f) -> vec4f {
  let limit = material.shadowLimit;
  let ratio = material.elevation / material.shadow.x;
  let ray = delta * (limit / length(vec3f(delta, limit))) * ratio;
  let blur = material.shadow.y * 0.5 * ratio;
  if (any(abs(p + ray * 0.5) > halfSize + abs(ray) * 0.5 + 4.0 * blur)) {
    return vec4f(0);
  }
  var low = 0.0f;
  var high = 1.0f;
  for (var i = 0; i < 8; i++) {
    let t = (low + high) * 0.5;
    let outline = keyOutline(halfSize, t);
    let n = roundedRectField(p + ray * t, outline.xy, outline.z).xy;
    let support = dot(abs(n), halfSize - material.radius) + material.radius;
    if (dot(n, p) > support) { low = t; } else { high = t; }
  }
  let outline = keyOutline(halfSize, high);
  let d = roundedRect(p + ray * high, outline.xy, outline.z);
  let sigma = max(0.35 / min(frame.scale.x, frame.scale.y), blur * high);
  return vec4f(0, 0, 0, normalCDF(-d / sigma) * material.shadow.z);
}

fn keySample(p: vec2f, halfSize: vec2f, center: vec2f) -> vec4f {
  let unit = min(halfSize.x, halfSize.y);
  let top = keyOutline(halfSize, 1.0);
  let uv = p / top.xy;
  let crown = top.xy - 0.034 * unit * uv.yx * uv.yx;
  let face = roundedRectField(p, crown, top.z);
  let foot = roundedRectField(p, halfSize, material.radius);
  let run = max(face.z - foot.z, 0.001);
  let down = clamp(face.z / run, 0.0, 1.0);
  let side = roundedRectField(p, mix(crown, halfSize, down), mix(top.z, material.radius, down));

  // An elliptical scoop is deepest under the legend and rises toward the lip.
  let bowl = uv * vec2f(0.56, 0.44);
  let dish = vec3f(-bowl, sqrt(max(0.0, 1.0 - dot(bowl, bowl))));
  let roll = smoothstep(-0.10, 0.085, face.z / unit);
  let slope = normalize(vec3f(side.xy * material.elevation, run));
  let normal = normalize(mix(dish, slope, roll));
  var finish = material;
  finish.power *= 1.0 - 0.18 * material.darkMode;
  let geometry = CeramicGeometry(normal, 1.0, center + p, 0.0, normal.xy * roll, center);
  return lightCeramic(finish, geometry);
}

@fragment fn keycap(in: VertexOut) -> @location(0) vec4f {
  let halfSize = in.card.zw * 0.5;
  let p = in.local - halfSize;
  let center = in.card.xy + halfSize;
  let coverage = surfaceMask(roundedRect(p, halfSize, material.radius));
  var color = vec4f(0);
  if (coverage > 0.0) {
    // The lip is less than two CSS pixels wide at the default size.
    let a = vec2f(0.375, 0.125) / frame.scale;
    let b = vec2f(-0.125, 0.375) / frame.scale;
    let face = keySample(p+a, halfSize, center) + keySample(p-a, halfSize, center)
             + keySample(p+b, halfSize, center) + keySample(p-b, halfSize, center);
    color = applyElevationBrightness(face * (0.25 * coverage), coverage);
  }
  if (coverage == 1.0) { return color; }
  return color + keyShadow(p, halfSize, material.lamp - center - p) * (1.0 - coverage);
}`;

export const keycap: Material<CeramicOptions> = {
  create(options) {
    const surface = createCeramicMaterial(options);
    return {
      ...surface,
      shader: surface.shader + keycapWGSL,
      passes: ["keycap"],
    };
  },
};
