import { glazeWGSL } from './glaze.js';
export const ceramicLightingWGSL = /* wgsl */ `
struct CeramicGeometry {
 normal:vec3f, coverage:f32, local:vec2f, extent:vec2f, center:vec2f, position:vec2f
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
fn ceramicFace(material:CeramicOptics,local:vec2f,halfSize:vec2f,fromLight:vec2f,relief:f32)->vec4f {
  let pigment=ceramicPigment(material);
  let direction=ceramicLightDirection(fromLight,material.reflection.x).xy;
  let extent=max(dot(halfSize,abs(direction)),0.001f);
  let side=clamp(dot(local,direction)/extent,-1.0f,1.0f)*length(direction);
  let illumination=clamp(-side*material.gradient.x*0.2f,0.0f,1.0f);
  let shade=clamp(side*material.gradient.x*0.012f,0.0f,1.0f);
  return over(vec4f(vec3f(illumination),illumination+shade)*relief,pigment);
}
fn lightCeramic(material:CeramicOptics,g:CeramicGeometry,light:vec2f,relief:f32)->vec4f {
  let mask=g.coverage;
  let toLight=light-g.position;
  let base=ceramicFace(material,g.local,g.extent,g.center-light,relief);
  return ceramicGlaze(material,g.normal,ceramicLamps(material,toLight),vec2f(1),frame.hdr,base)*mask;
}
`;
