import { roundedRectWGSL } from "../../shared/rounded-rect.js";
export const geometryWGSL = /* wgsl */ `
${roundedRectWGSL}
// The straight edges move in by the same distance as the corner radius shrinks.
fn insetRoundedRect(p:vec2f,halfSize:vec2f,radius:f32,inset:f32)->f32 {
  return roundedRect(p,halfSize-vec2f(inset),max(0.0f,radius-inset));
}
fn surfaceMask(d:f32)->f32 { let aa=max(fwidth(d),0.4); return 1-smoothstep(-aa,aa,d); }
fn over(front:vec4f,back:vec4f)->vec4f {return front+back*(1-front.a);}
`;
