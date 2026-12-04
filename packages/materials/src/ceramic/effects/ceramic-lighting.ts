import { darkReflectionWGSL } from './dark-reflection.js';
/** The original Ceramic optical equations, with explicit geometry inputs.
 * Geometry supplies the calibrated shading normal and rim coverage; lighting
 * does not infer a shape or substitute a physical fillet for the authored rim.
 */
export const ceramicLightingWGSL = /* wgsl */ `
struct CeramicGeometry {
 normal:vec3f, outlineNormal:vec2f, edge:f32, coverage:f32,
 rimCoverage:f32, band:f32, local:vec2f, extent:vec2f,
 center:vec2f, position:vec2f, visibility:f32, fresnelNormal:vec3f, reflectionNormal:vec3f
}
${darkReflectionWGSL}
fn ceramicOcclusion(color:vec4f,g:CeramicGeometry,material:CeramicOptics)->vec4f {
 return vec4f(color.rgb*(1.0-(1.0-g.visibility)*material.shadow.z),color.a);
}
fn lightCeramic(material:CeramicOptics,g:CeramicGeometry,light:vec2f,relief:f32)->vec4f {
  let halfSize=g.extent;let p=g.local;let mask=g.coverage;
  let delta=g.center-light;
  var result=vec4f(material.colorMode.xyz,1)*material.colorMode.w*mask;
  if(material.optics.y>0.5){
  let direction=delta/length(vec3f(delta,material.reflection.x));let extent=dot(halfSize,abs(direction));
  let side=dot(p,direction)/max(extent,0.001)*length(direction);
  let illumination=material.gradient.x*max(-side,0);let shade=material.gradient.y*max(side,0);
  result=over(vec4f(vec3f(illumination*(1-shade)),illumination+shade-illumination*shade)*(relief*result.a),result);
  }
  let toLight=light-g.position;
  let lightDir=normalize(vec3f(toLight,material.reflection.x));
  let grad=g.outlineNormal;let edge=g.edge;let rimMask=g.rimCoverage*relief;
  let glossy=material.optics.x>0.5;
  let exposure=clamp(rimMask/max(mask,0.0001f),0,1);
  if(glossy){
    let halfVec=normalize(lightDir+vec3f(0,0,1));
    let reflection=darkReflection(material,grad,edge,exposure,halfVec,toLight,g.fresnelNormal,g.reflectionNormal);
    return ceramicOcclusion(over(vec4f(mask*reflection),result),g,material);
  }
  let curved=normalize(mix(vec3f(0,0,1),g.normal,exposure));
  let face=ceramicEmitter(material,curved,toLight)*material.floating.x/2.4;
  result=mix(result,vec4f(mask),clamp(face,0,1));
  let facingDirection=dot(grad,lightDir.xy);
  let facing=pow(max(facingDirection,0),mix(1.5f,0.45f,material.floating.y));let band=g.band;
  let highlight=clamp((0.25*facing)*band*material.floating.x,0,1);
  let rimShade=band*material.floating.z*smoothstep(0,0.8,-facingDirection);
  return ceramicOcclusion(over(vec4f(vec3f(highlight),highlight+rimShade*(1-highlight))*relief,result),g,material);
}
`;
