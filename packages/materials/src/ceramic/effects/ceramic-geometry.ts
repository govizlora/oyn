export const ceramicBevelWGSL = /* wgsl */ `
// Numerator and denominator of the normalized profile slope: -dz/du.
// Keeping the square root in the vertical component also defines the endpoint.
fn ceramicShoulder(u:f32)->vec2f {
  let u2=u*u;
  return vec2f(2.0f*u2*u,sqrt(1.0f-u2*u2));
}
`;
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
    // The boundary has a vertical tangent. Shade a covered sample inside its pixel.
    let u=clamp(1.0f+min(d,-0.5f*footprint)/width,0.0f,1.0f);
    let shoulder=ceramicShoulder(u);
    let outward=gradient(p,b,outline.radius);
    let xy=p/b;
    let sag=0.12f;
    let crown=1.0f-sag*dot(xy,xy);
    let crownSlope=2.0f*sag*xy/b;
    // Differentiate crown * shoulder height before normalizing.
    let slope=crown*outward*(shoulder.x/width)+crownSlope*shoulder.y*shoulder.y;
    normal=normalize(vec3f(rise*slope,shoulder.y));
  }
  return CeramicGeometry(normal,coverage,local,extent,center,center+local);
}
`;
