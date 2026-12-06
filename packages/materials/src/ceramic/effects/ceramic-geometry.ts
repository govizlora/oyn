export const ceramicBevelWGSL = /* wgsl */ `
fn ceramicBevelNormal(grad:vec2f,edge:f32)->vec3f {
 let angle=smoothstep(0.0f,1.0f,edge*edge)*1.48f;
 return vec3f(grad*sin(angle),cos(angle));
}
`;
/** Analytic rounded-card geometry adapter. No light or material-color logic. */
export const ceramicGeometryWGSL = /* wgsl */ `
${ceramicBevelWGSL}
fn roundedCeramicGeometry(local:vec2f,extent:vec2f,outline:CeramicOutline,rim:f32,exposure:f32,relief:f32,center:vec2f)->CeramicGeometry {
 let p=local-outline.offset;let b=outline.halfSize;let radius=outline.radius;
 let d=roundedRect(p,b,radius);let mask=surfaceMask(d);
 let width=rim*exposure;
 let inner=insetRoundedRect(p,b,radius,width);
 // Subtract coverages: mask*(1-innerMask) leaves a halo even at zero rim width.
 let rimMask=max(0,mask-surfaceMask(inner));
 // Keep the calibrated glaze profile anchored in CSS space while the exposed
 // band shrinks. Rescaling its steep specular lobe through pixel centers makes
 // shallow rims flash.
 let grad=gradient(p,b,radius);let edge=clamp(1+d/max(rim,0.0001),0.0f,1.0f);
 let exposed=clamp(rimMask/max(mask,0.0001f),0,1)*relief;
 let normal=normalize(mix(vec3f(0,0,1),ceramicBevelNormal(grad,edge),exposed));
 return CeramicGeometry(normal,mask,local,extent,center,center+local);
}
`;
