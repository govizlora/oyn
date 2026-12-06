export const ceramicBevelWGSL = /* wgsl */ `
fn ceramicBevelNormal(outward:vec2f,u:f32,rise:f32,reach:f32)->vec3f {
  return normalize(vec3f(outward*rise*u,reach*sqrt(1.0f-u*u)));
}
`;
/** A gently crowned face rolled into the CSS outline with an elliptical shoulder. */
export const ceramicGeometryWGSL = /* wgsl */ `
${ceramicBevelWGSL}
fn roundedCeramicGeometry(local:vec2f,extent:vec2f,outline:CeramicOutline,rim:f32,height:f32,center:vec2f)->CeramicGeometry {
  let p=local-outline.offset;
  let b=max(outline.halfSize,vec2f(0.0001f));
  let d=roundedRect(p,b,outline.radius);
  let coverage=surfaceMask(d);
  let width=min(rim,min(b.x,b.y));
  let rise=clamp(height,0.0f,width);
  let footprint=fwidth(d);
  var normal=vec3f(0,0,1);
  if(rise>0.0f){
    // Sample the covered half pixel inside the vertical tangent.
    let u=clamp(1.0f+min(d,-0.5f*footprint)/width,0.0f,1.0f);
    let shoulder=ceramicBevelNormal(gradient(p,b,outline.radius),u,rise,width);
    // Height = rise * crown * sqrt(1-u²). Differentiate the product once.
    let xy=p/b;
    let sag=0.12f;
    let crown=1.0f-sag*dot(xy,xy);
    let crownSlope=2.0f*sag*rise*sqrt(1.0f-u*u)*xy/b;
    normal=normalize(vec3f(crown*shoulder.xy+shoulder.z*crownSlope,shoulder.z));
  }
  return CeramicGeometry(normal,coverage,local,extent,center,center+local);
}
`;
