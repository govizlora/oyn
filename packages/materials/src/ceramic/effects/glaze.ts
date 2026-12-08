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

struct CeramicLamp { direction:vec3f, distanceSquared:f32 }
struct CeramicLamps { main:CeramicLamp, side:CeramicLamp }
fn ceramicLamp(offset:vec2f,height:f32)->CeramicLamp {
  let delta=vec3f(offset,max(height,0.0001f));
  let squared=dot(delta,delta);
  return CeramicLamp(delta*inverseSqrt(squared),squared);
}
fn ceramicLamps(m:CeramicOptics,offset:vec2f)->CeramicLamps {
  return CeramicLamps(ceramicLamp(offset,m.reflection.x),ceramicLamp(offset,m.floating.x));
}
fn filteredCeramicGlaze(m:CeramicOptics,n:vec3f,lamps:CeramicLamps,visible:vec2f,hdr:f32,substrate:vec4f,crossVariance:f32)->vec4f {
  let viewCos=clamp(n.z,0.0f,1.0f);
  let exitCos=transmittedCosine(viewCos);
  let fresnel=glazeFresnel(viewCos,exitCos);
  let light=lamps.main.direction;
  let ray=reflect(vec3f(0,0,-1),n);

  // Angular footprints of the Key light and Edge light.
  let radii=m.gradient.zx;
  let squared=radii*radii;
  let angular=squared/(vec2f(lamps.main.distanceSquared,lamps.side.distanceSquared)+squared);
  let lowDir=lamps.side.direction;
  let delta=ray-light;
  let lowDelta=ray-lowDir;
  let separation=0.5f*vec2f(dot(delta,delta),dot(lowDelta,lowDelta));
  let tilt=dot(n.xy,n.xy);
  let tangent=vec3f(-n.y,n.x,0)*inverseSqrt(max(tilt,0.00000001f));
  let tangentOffset=vec2f(dot(delta,tangent),dot(lowDelta,tangent));
  let along=0.5f*tangentOffset*tangentOffset;
  let roughVariance=max(0.000001f,0.0004f/max(m.reflection.z,0.0004f));
  let acrossWidth=angular+roughVariance+crossVariance;
  let alongWidth=angular+roughVariance+m.gradient.w*tilt;
  let offset=along/alongWidth+(separation-along)/acrossWidth;
  let normalization=inverseSqrt(alongWidth*acrossWidth);

  // Integrate a normalized GGX slope distribution over one circular emitter
  // in the local angular plane. Stretch its footprint along the bevel.
  let keyWidth=angular.x+roughVariance;
  let diskDelta=angular.x-roughVariance-2.0f*offset.x*keyWidth;
  let disk=0.5f*(1.0f+diskDelta*inverseSqrt(diskDelta*diskDelta+4.0f*angular.x*roughVariance));
  let keyImage=disk*keyWidth*normalization.x;
  let direct=25.0f*m.floating.w*visible.x*keyImage*select(0.0f,1.0f,dot(n,light)>0 && angular.x>0);

  // A vertical diffuser projects to zero area when viewed straight down.
  let edgeImage=exp(-offset.y)*angular.y*normalization.y;
  let sideImage=length(ray.xy)*edgeImage*exp(-3.0f*(ray.z-lowDir.z)*(ray.z-lowDir.z));
  let lowExtent=max(sqrt(angular.y),0.0001f);
  let exposed=smoothstep(-lowExtent,lowExtent,dot(n,lowDir));
  let grazing=14.0f*m.floating.w*visible.y*sideImage*(1.0f-lowDir.z*lowDir.z)*sqrt(angular.y)*exposed;
  // A broad horizon remains visible from every azimuth, including the unlit side.
  let horizon=exp(-3.6f*ray.z*ray.z);
  let room=1.65f*horizon*m.colorMode.w*m.reflection.y;
  let radiance=fresnel*(direct+grazing+room);

  let lightness=dot(m.colorMode.rgb,vec3f(0.2126,0.7152,0.0722));
  let opticalDepth=mix(5.8f,3.5f,lightness);
  let reflected=ceramicHighlight(radiance,hdr);
  // Direct transmission across parallel interfaces. The compositor samples
  // the backdrop at the pixel, neglecting the thin slab's lateral ray shift.
  let through=m.colorMode.w*(1.0f-fresnel)*(1.0f-fresnel)*exp(-opticalDepth/exitCos);
  return reflected+substrate*((1.0f-reflected.a)*(1.0f-through));
}
fn ceramicGlaze(m:CeramicOptics,n:vec3f,lamps:CeramicLamps,visible:vec2f,hdr:f32,substrate:vec4f)->vec4f {
  return filteredCeramicGlaze(m,n,lamps,visible,hdr,substrate,0.0f);
}
`;
