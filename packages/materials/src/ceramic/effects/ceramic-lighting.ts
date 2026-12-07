import { glazeWGSL } from './glaze.js';
export const ceramicLightingWGSL = /* wgsl */ `
struct CeramicGeometry {
 normal:vec3f, coverage:f32, position:vec2f, crossVariance:f32
}
${glazeWGSL}
fn ceramicLightDirection(delta:vec2f,z:f32)->vec3f {
  let v=vec3f(delta,z);
  return v/max(length(v),0.000001f);
}
fn ceramicPigment(m:CeramicOptics)->vec4f {
  let exposed=smoothstep(0.0f,max(m.shape.z,0.0001f),m.shape.y);
  return vec4f(m.colorMode.rgb*(1.0f-m.shape.x*(1.0f-exposed)),1)*m.colorMode.w;
}
fn lightCeramic(material:CeramicOptics,g:CeramicGeometry,light:vec2f)->vec4f {
  let mask=g.coverage;
  let toLight=light-g.position;
  let base=ceramicPigment(material);
  return filteredCeramicGlaze(material,g.normal,ceramicLamps(material,toLight),vec2f(1),frame.hdr,base,g.crossVariance)*mask;
}
`;
