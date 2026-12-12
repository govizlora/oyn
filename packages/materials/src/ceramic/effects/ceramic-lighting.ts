import { glazeWGSL } from './glaze.js';
export const ceramicLightingWGSL = /* wgsl */ `
${glazeWGSL}
fn surfaceLamps(m: CeramicOptics, offset: vec2f) -> CeramicLamps {
  let hover = select(1.0f, m.hoverKeyScale, m.hovered > 0.0f);
  let keyScale = select(0.0f, hover, m.pigment.a > 0.0f);
  return ceramicLamps(offset, vec2f(m.keyHeight, m.edgeHeight), m.radii.zyx,
                      m.power, m.roomStrength, keyScale);
}

// A cut moves both reflectors farther from the lights, leaving the shadow rig fixed.
fn belowSurface(m: CeramicOptics, depth: f32) -> CeramicOptics {
  var result = m;
  result.keyHeight += depth;
  result.edgeHeight += depth;
  return result;
}

fn ceramicLightDirection(delta:vec2f,z:f32)->vec3f {
  let v=vec3f(delta,z);
  return v/max(length(v),0.000001f);
}
fn ceramicPigment(m:CeramicOptics)->vec4f {
  return vec4f(m.pigment.rgb*m.pigment.a,m.pigment.a);
}
// One broad light direction per component. Its strength has no distance falloff.
fn ceramicFaceLight(m:CeramicOptics,centerToLight:vec2f,strength:f32)->vec2f {
  let power=m.power;
  return ceramicLightDirection(centerToLight,m.keyHeight).xy*(0.085f*strength*power/(1.0f+power));
}
fn shadeCeramicFace(m:CeramicOptics,normal:vec3f,tilt:vec2f,fill:vec2f,pigment:vec4f,
                    lamps:CeramicLamps,crossVariance:f32)->vec4f {
  let shift=dot(tilt,fill);
  let base=vec4f(pigment.rgb*(1.0f+min(shift,0.0f))
                 +max(shift,0.0f)*(vec3f(1.0f)-0.65f*pigment.rgb),
                 pigment.a+(1.0f-pigment.a)*abs(shift));
  return filteredCeramicGlaze(m.pigment, normal, lamps, frame.hdr, base, crossVariance);
}
fn lightCeramic(material:CeramicOptics,g:CeramicGeometry)->vec4f {
  return shadeCeramicFace(material,g.normal,g.bodyTilt,ceramicFaceLight(material,material.lamp-g.center,material.raisedFill),
                          ceramicPigment(material),surfaceLamps(material,material.lamp-g.position),
                          g.crossVariance)*g.coverage;
}
`;
