export const darkReflectionWGSL = /* wgsl */ `
struct CeramicOptics { shape: vec4f, colorMode: vec4f, optics: vec4f, shadow: vec4f, reflection: vec4f, floating: vec4f, gradient: vec4f, wallLight: vec4f }
// Brightness can exceed diffuse white. Alpha still describes the SDR reflection coverage.
fn ceramicHighlight(intensity:f32,hdr:f32)->vec4f {
  let coverage=clamp(intensity,0,1);
  let radiance=select(coverage,intensity,hdr>0);
  return vec4f(vec3f(radiance),coverage);
}
// Intersect the reflected view ray with the light plane. The same circular
// emitter compresses into an arc where the glaze normal turns at the bevel.
fn ceramicEmitter(m:CeramicOptics,n:vec3f,toLight:vec2f)->f32 {
  let ray=reflect(vec3f(0,0,-1),n);
  if(ray.z<=0 || m.floating.w==0){return 0;}
  let offset=toLight-ray.xy*(m.reflection.x/max(ray.z,0.0001f));
  let distance=length(offset);
  let rootSharpness=sqrt(m.reflection.z);
  let q=distance*rootSharpness/max(max(0.01f*rootSharpness,0.5f*m.shape.z),0.000001f);
  let core=exp2(-q*q);
  let t=distance/max(m.gradient.z,0.0001f);
  let halo=select(0.0f,1.0f,m.gradient.z>0)*(1-smoothstep(0.5f,1.0f,t))/(1+12*t*t);
  return m.floating.w*(0.56*core+0.44*halo);
}
fn ceramicReflection(material:CeramicOptics,grad:vec2f,edge:f32,exposure:f32,halfVec:vec3f,toLight:vec2f,normalFresnel:vec3f,normalSpec:vec3f,hdr:f32)->vec4f {
  let viewDir=vec3f(0,0,1);
  let edgeCurve=pow(edge,1.15);let specCurve=pow(edge,2.25);
  let nh=max(dot(normalSpec,halfVec),0);let spec=select(1.0f,pow(nh,mix(82.0,210.0,edgeCurve)*material.reflection.z),material.reflection.z>0);
  let fresnel=pow(1-max(dot(normalFresnel,viewDir),0),2.1);
  let lightLen=max(length(toLight),0.0001);let toLightDir=toLight/lightLen;
  let facing=pow(max(dot(grad,toLightDir),0),0.75);
  let attenuation=1/(1+lightLen*0.0035);
  let specAttenuation=1/(1+lightLen*0.009+lightLen*lightLen*0.00002);
  let borderBand=0.2+0.8*edgeCurve;
  let response=spec*specAttenuation*(0.35+0.65*facing)*(0.15+0.85*specCurve)*4.2*material.reflection.y+fresnel*(0.15+0.85*facing)*1.6*material.gradient.w;
  let intensity=response*borderBand*attenuation*2.6 + 0.004*pow(edge,6.0f)*material.gradient.w;
  let faceNormal=normalize(mix(viewDir,normalSpec,clamp(exposure,0,1)));
  let face=ceramicHighlight(ceramicEmitter(material,faceNormal,toLight)*material.reflection.y,hdr);
  let bevel=exposure*smoothstep(0.0f,0.35f,edge);
  let rim=ceramicHighlight(intensity,hdr)*bevel;
  return rim+face*(1-rim.a);
}
fn darkReflection(material:CeramicOptics,grad:vec2f,edge:f32,exposure:f32,halfVec:vec3f,toLight:vec2f,normalFresnel:vec3f,normalSpec:vec3f)->f32 {
  return ceramicReflection(material,grad,edge,exposure,halfVec,toLight,normalFresnel,normalSpec,0.0f).a;
}
`;
