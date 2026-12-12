import { lightsWGSL } from "./lights.js";

export const glazeWGSL = /* wgsl */ `
${lightsWGSL}
fn ceramicHighlight(intensity:f32,hdr:f32)->vec4f {
  let coverage=clamp(intensity,0,1);
  let radiance=select(coverage,intensity,hdr>0);
  return vec4f(vec3f(radiance),coverage);
}

// Air to glaze, unpolarized light. The transmitted cosine follows Snell's law.
const glazeIOR=1.5f;
fn transmittedCosine(c:f32)->f32 {
  return sqrt(1.0f-(1.0f-c*c)/(glazeIOR*glazeIOR));
}
fn glazeFresnel(c:f32,ct:f32)->f32 {
  let s=(c-glazeIOR*ct)/(c+glazeIOR*ct);
  let p=(glazeIOR*c-ct)/(glazeIOR*c+ct);
  return 0.5f*(s*s+p*p);
}

fn filteredCeramicGlaze(pigment: vec4f, n: vec3f, lamps: CeramicLamps, hdr: f32,
                       substrate: vec4f, crossVariance: f32) -> vec4f {
  let viewCos = clamp(n.z, 0.0f, 1.0f);
  let exitCos = transmittedCosine(viewCos);
  let fresnel = glazeFresnel(viewCos, exitCos);
  let radiance = fresnel * reflectedStudio(n, lamps, crossVariance);
  let lightness=dot(pigment.rgb,vec3f(0.2126,0.7152,0.0722));
  let opticalDepth=mix(5.8f,3.5f,lightness);
  let reflected=ceramicHighlight(radiance,hdr);
  // Direct transmission across parallel interfaces. The compositor samples
  // the backdrop at the pixel, neglecting the thin slab's lateral ray shift.
  let through=pigment.w*(1.0f-fresnel)*(1.0f-fresnel)*exp(-opticalDepth/exitCos);
  return reflected+substrate*((1.0f-reflected.a)*(1.0f-through));
}
`;
