export const ceramicBevelWGSL = /* wgsl */ `
fn ceramicBevelNormal(grad:vec2f,edge:f32)->vec3f {
 let angle=smoothstep(0.0f,1.0f,edge*edge)*1.48f;
 return vec3f(grad*sin(angle),cos(angle));
}
`;
/** Analytic rounded-card geometry adapter. No light or material-color logic. */
export const ceramicGeometryWGSL = /* wgsl */ `
${ceramicBevelWGSL}
fn roundedCeramicGeometry(local:vec2f,extent:vec2f,outline:CeramicOutline,rim:f32,height:f32,center:vec2f)->CeramicGeometry {
 let p=local-outline.offset;let b=outline.halfSize;let radius=outline.radius;
 let d=roundedRect(p,b,radius);let mask=surfaceMask(d);
 let width=max(rim,0.0001f);
 let edge=clamp(1.0f+d/width,0.0f,1.0f);
 let bevel=ceramicBevelNormal(gradient(p,b,radius),edge);
 // Scaling a height profile scales its slope. Zero rise leaves a flat face.
 let rise=clamp(height,0.0f,rim);
 let normal=normalize(vec3f(bevel.xy*(rise/width),bevel.z));
 return CeramicGeometry(normal,mask,local,extent,center,center+local);
}
`;
