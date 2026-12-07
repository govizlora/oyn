export const insetSurfaceWGSL = /* wgsl */ `
// The opening is sharp. At the floor both slope and curvature reach zero.
fn insetProfile(distance:f32,width:f32,depth:f32)->vec3f {
  if(distance<0 || (width==0 && distance==0)){return vec3f(0,0,1);}
  if(distance>=width){return vec3f(depth,0,1);}
  let u=sqrt(distance/width);
  let v=1-u;
  let v2=v*v;
  return vec3f(depth*(1-v2*v),3*depth*v2,2*width*u);
}
struct InsetSection { distance:f32, halfFootprint:f32, mask:f32, facing:vec2f, width:f32 }
fn insetCeramicSection(in:VertexOut)->InsetSection {
  let halfSize=in.card.zw*0.5;
  let outline=ceramicOutline(halfSize);
  let p=in.local-halfSize-outline.offset;
  let field=roundedRectField(p,outline.halfSize,outline.radius);
  let silhouette=field.z;
  let width=min(material.wallLight.z,max(min(halfSize.x,halfSize.y)-1.0f,0.0f));
  return InsetSection(-silhouette,surfaceHalfFootprint(silhouette),surfaceMask(silhouette),-field.xy,width);
}
// Project the emitter through nested cross-sections of the rounded opening.
// Each slice clips the visible lamp footprint, including the opening above a sloped receiver.
fn insetVisibility(p:vec2f,outline:CeramicOutline,section:InsetSection,depth:f32,
                   drop:f32,toLight:vec2f,optics:CeramicOptics)->vec2f {
  let b=outline.halfSize;
  let heights=vec2f(optics.reflection.x,optics.floating.x)+drop;
  let radii=vec2f(optics.gradient.z/0.76f,optics.gradient.x);
  var visible=vec2f(1);
  for(var i=0;i<4;i++){
    let inset=f32(i)*0.25f*clamp(section.distance,0.0f,section.width);
    let rise=drop-insetProfile(inset,section.width,depth).x;
    if(rise<=0){break;}
    let projection=rise/heights;
    let d=vec2f(insetRoundedRect(p+toLight*projection.x,b,outline.radius,inset),
                insetRoundedRect(p+toLight*projection.y,b,outline.radius,inset));
    let penumbra=max(vec2f(0.0001f),radii*projection);
    visible=min(visible,1-smoothstep(-penumbra,penumbra,d));
  }
  return mix(vec2f(1),visible,optics.floating.yz);
}
fn insetCeramic(in:VertexOut,section:InsetSection,material:CeramicOptics,grooveSlope:vec2f)->vec4f {
  let depth=-material.shape.y;
  let toLight=frame.viewportLight.zw-(in.card.xy+in.local);
  let halfSize=in.card.zw*0.5f;
  let outline=ceramicOutline(halfSize);
  let p=in.local-halfSize-outline.offset;
  let drop=insetProfile(section.distance,section.width,depth).x;
  let visible=insetVisibility(p,outline,section,depth,drop,toLight,material);
  var optics=material;
  optics.floating.x+=drop;
  optics.reflection.x+=drop;
  let lamps=ceramicLamps(optics,toLight);
  // Four azimuth samples of the cosine-weighted sky above the rim.
  let gaps=max(vec4f(outline.halfSize-p,outline.halfSize+p),vec4f(0));
  let openSky=dot(gaps*gaps/max(gaps*gaps+drop*drop,vec4f(0.000001f)),vec4f(0.25f));
  let sky=mix(1.0f,openSky,material.wallLight.w);
  // Integrate normals over the covered part of the pixel inside the opening.
  let relief=ceramicRelief(depth);
  let face=ceramicPigment(optics);
  var surface=vec4f(0);
  // All samples on the level floor have the same normal, including a groove's slope.
  let start=max(0.0f,section.distance-section.halfFootprint);
  let end=max(0.0f,section.distance+section.halfFootprint);
  let samples=select(4,1,start>=section.width);
  for(var i=0;i<samples;i++){
    let distance=mix(start,end,(f32(i)+0.5f)/f32(samples));
    let tangent=insetProfile(distance,section.width,depth).yz;
    let normal=grooveNormal(vec3f(section.facing*tangent.x,tangent.y),grooveSlope);
    let ambient=0.65f;
    let diffuse=ambient*sky*(0.5f+0.5f*normal.z)+(1-ambient)*visible.x*max(dot(normal,lamps.main.direction),0);
    let reference=ambient+(1-ambient)*lamps.main.direction.z;
    let gain=(diffuse/reference-1)*relief;
    let highlight=ceramicHighlight(max(gain,0.0f),frame.hdr);
    let shade=clamp(-gain,0.0f,1.0f);
    let base=over(vec4f(highlight.rgb,highlight.a+shade*(1-highlight.a)),face);
    surface+=ceramicGlaze(optics,normal,lamps,visible,frame.hdr,base);
  }
  surface/=f32(samples);
  if(material.wallLight.x>0){
    let local=in.local/(in.card.zw*0.5f)-1.0f;
    let distance=section.distance;
    let band=exp(-distance*distance/36.0f)*smoothstep(0.0f,1.0f,distance);
    let ends=1.0f-smoothstep(0.0f,0.7f,abs(local.x-material.wallLight.y));
    let strength=0.85f;
    let glow=strength*band*ends*smoothstep(0.0f,0.55f,local.y);
    surface=over(ceramicHighlight(glow,frame.hdr),surface);
  }
  return surface*section.mask;
}
`;
