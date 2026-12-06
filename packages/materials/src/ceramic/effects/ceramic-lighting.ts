import { darkReflectionWGSL } from './dark-reflection.js';
/** The original Ceramic optical equations, with explicit geometry inputs.
 * Geometry supplies the calibrated shading normal and rim coverage; lighting
 * does not infer a shape or substitute a physical fillet for the authored rim.
 */
export const ceramicLightingWGSL = /* wgsl */ `
struct CeramicGeometry {
 normal:vec3f, outlineNormal:vec2f, edge:f32, coverage:f32,
 rimCoverage:f32, local:vec2f, extent:vec2f,
 center:vec2f, position:vec2f, visibility:f32, fresnelNormal:vec3f, reflectionNormal:vec3f
}
${darkReflectionWGSL}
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
fn ceramicOcclusion(color:vec4f,g:CeramicGeometry,material:CeramicOptics)->vec4f {
 return vec4f(color.rgb*(1.0-(1.0-g.visibility)*material.shadow.z),color.a);
}
fn lightCeramic(material:CeramicOptics,g:CeramicGeometry,light:vec2f,relief:f32)->vec4f {
  let mask=g.coverage;
  let result=ceramicFace(material,g.local,g.extent,g.center-light,relief)*mask;
  let toLight=light-g.position;
  let lightDir=ceramicLightDirection(toLight,material.reflection.x);
  let grad=g.outlineNormal;let edge=g.edge;let rimMask=g.rimCoverage*relief;
  let exposure=clamp(rimMask/max(mask,0.0001f),0,1);
  let halfVec=normalize(lightDir+vec3f(0,0,1));
  let reflection=ceramicReflection(material,grad,edge,exposure,halfVec,toLight,g.fresnelNormal,g.reflectionNormal,frame.hdr);
  return ceramicOcclusion(over(mask*reflection,result),g,material);
}
`;
