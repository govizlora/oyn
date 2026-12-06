export const glazeWGSL = /* wgsl */ `
struct CeramicOptics { shape: vec4f, colorMode: vec4f, optics: vec4f, shadow: vec4f, reflection: vec4f, floating: vec4f, gradient: vec4f, wallLight: vec4f }

fn ceramicHighlight(intensity:f32,hdr:f32)->vec4f {
  let coverage=clamp(intensity,0,1);
  let radiance=select(coverage,intensity,hdr>0);
  return vec4f(vec3f(radiance),coverage);
}

// Air to glaze, unpolarized light. The transmitted cosine follows Snell's law.
const glazeIOR=1.5f;
fn transmittedCosine(c:f32)->f32 {
  return sqrt(1.0f-(1.0f-c*c)/(glazeIOR*glazeIOR));
}
fn glazeFresnel(c:f32,ct:f32)->f32 {
  let s=(c-glazeIOR*ct)/(c+glazeIOR*ct);
  let p=(glazeIOR*c-ct)/(glazeIOR*c+ct);
  return 0.5f*(s*s+p*p);
}

fn ceramicGlaze(m:CeramicOptics,n:vec3f,toLight:vec2f,visible:f32,hdr:f32,substrate:vec4f)->vec4f {
  let viewCos=clamp(n.z,0.0f,1.0f);
  let exitCos=transmittedCosine(viewCos);
  let fresnel=glazeFresnel(viewCos,exitCos);
  let lamp=vec3f(toLight,max(m.reflection.x,0.0001f));
  let light=normalize(lamp);
  let lightCos=clamp(dot(n,light),0.0f,1.0f);
  let ray=reflect(vec3f(0,0,-1),n);

  // The core and diffuser share a centre. Filter both angular sizes with the
  // same glaze roughness, preserving their respective integrated radiance.
  let radii=m.gradient.z*vec2f(0.76f,m.gradient.y);
  let squared=radii*radii;
  let angular=squared/(dot(lamp,lamp)+squared);
  let roughVariance=max(0.000001f,0.0004f/max(m.reflection.z,0.0004f));
  let variance=angular+roughVariance;
  let separation=0.5f*dot(ray-light,ray-light);
  let weights=vec2f(0.84f,0.16f);
  let image=dot(weights,exp(-separation/variance)*angular/variance);
  let lampVariance=dot(weights,angular);
  let power=25.0f*m.floating.w*visible;
  let direct=power*image*select(0.0f,1.0f,lightCos>0);
  // A dim, azimuth-independent room is brightest along the reflected horizon.
  let horizon=exp(-4.0f*ray.z*ray.z);
  let room=0.8f*horizon*m.colorMode.w;
  let radiance=fresnel*(direct+room)*m.reflection.y;

  // Single isotropic scattering in a locally planar skin. Integrating
  // exp(-depth*(1/cosIn + 1/cosOut)) accounts for extinction on both legs.
  // Optical depth includes pigment absorption; black bodies absorb more.
  let entryCos=transmittedCosine(lightCos);
  let path=1.0f/entryCos+1.0f/exitCos;
  let lightness=dot(m.colorMode.rgb,vec3f(0.2126,0.7152,0.0722));
  let opticalDepth=mix(5.8f,3.5f,lightness);
  let survival=exp(-opticalDepth*path);
  let scatter=(1.0f-survival)/(path*exitCos);
  let transmission=(1.0f-glazeFresnel(lightCos,entryCos))*(1.0f-fresnel);
  let albedo=0.015f+0.085f*m.colorMode.rgb;
  let body=albedo*(m.colorMode.w*power*m.reflection.y*0.5f*lampVariance*lightCos*transmission*scatter);
  let rgb=vec3f(radiance)+body;
  let coverage=clamp(max(rgb.r,max(rgb.g,rgb.b)),0.0f,1.0f);
  let reflected=vec4f(select(min(rgb,vec3f(1)),rgb,hdr>0),coverage);
  // Direct transmission across parallel interfaces. The compositor samples
  // the backdrop at the pixel, neglecting the thin slab's lateral ray shift.
  let through=m.colorMode.w*(1.0f-fresnel)*(1.0f-fresnel)*exp(-opticalDepth/exitCos);
  return reflected+substrate*((1.0f-coverage)*(1.0f-through));
}
`;
