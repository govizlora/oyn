export const insetSurfaceWGSL = /* wgsl */ `
const insetBend=25.5f;
// The opening is sharp. At the floor both slope and curvature reach zero.
fn insetProfile(distance:f32,width:f32,depth:f32)->vec3f {
  if(distance<0 || (width==0 && distance==0)){return vec3f(0,0,1);}
  if(distance>=width){return vec3f(depth,0,1);}
  let t=distance/width;
  let v=1-t;
  let q=v/(1+insetBend*t);
  return vec3f(depth*(1-v*v*q),depth*v*q*(3+insetBend*q),width);
}
struct InsetSection { distance:f32, footprint:f32, mask:f32, facing:vec2f, width:f32 }
fn insetCeramicSection(in:VertexOut)->InsetSection {
  let halfSize=in.card.zw*0.5;
  let outline=ceramicOutline(halfSize);
  let p=in.local-halfSize-outline.offset;
  let silhouette=roundedRect(p,outline.halfSize,outline.radius);
  let inward=-gradient(p,outline.halfSize,outline.radius);
  let width=min(material.wallLight.z,max(min(halfSize.x,halfSize.y)-1.0f,0.0f));
  return InsetSection(-silhouette,max(fwidth(silhouette),0.0001f),surfaceMask(silhouette),inward,width);
}
// Project the emitter through nested cross-sections of the rounded opening.
// Each slice clips the visible lamp footprint, including the opening above a sloped receiver.
fn insetVisibility(p:vec2f,outline:CeramicOutline,section:InsetSection,depth:f32,
                   drop:f32,toLight:vec2f,lampZ:f32,lampRadius:f32)->f32 {
  let b=outline.halfSize;
  var visible=1.0f;
  for(var i=0;i<4;i++){
    let inset=f32(i)*0.25f*clamp(section.distance,0.0f,section.width);
    let rise=drop-insetProfile(inset,section.width,depth).x;
    if(rise<=0){break;}
    let projection=rise/(lampZ+drop);
    let hit=p+toLight*projection;
    let d=insetRoundedRect(hit,b,outline.radius,inset);
    let penumbra=max(0.0001f,lampRadius*projection);
    visible=min(visible,1-smoothstep(-penumbra,penumbra,d));
  }
  return visible;
}
fn insetCeramic(in:VertexOut,section:InsetSection,material:CeramicOptics,grooveSlope:vec2f)->vec4f {
  let depth=-material.shape.y;
  let toLight=frame.viewportLight.zw-(in.card.xy+in.local);
  let halfSize=in.card.zw*0.5f;
  let outline=ceramicOutline(halfSize);
  let p=in.local-halfSize-outline.offset;
  let drop=insetProfile(section.distance,section.width,depth).x;
  let lampZ=material.reflection.x;
  let lampRadius=select(0.0f,0.5f*material.shadow.y/max(material.shadow.x,0.000001f)*lampZ,material.shadow.x>0);
  let visible=insetVisibility(p,outline,section,depth,drop,toLight,lampZ,lampRadius);
  var optics=material;
  optics.reflection.x+=drop;
  let light=ceramicLightDirection(toLight,optics.reflection.x);
  // Four azimuth samples of the cosine-weighted sky above the rim.
  let gaps=max(vec4f(outline.halfSize-p,outline.halfSize+p),vec4f(0));
  let sky=dot(gaps*gaps/max(gaps*gaps+drop*drop,vec4f(0.000001f)),vec4f(0.25f));
  let strength=material.reflection.y;
  // Coverage clips the opening. Sample its inner normal up to the sharp edge.
  let relief=ceramicRelief(depth);
  var lighting=vec4f(0);
  for(var i=0;i<4;i++){
    let distance=section.distance+((f32(i)+0.5f)/4.0f-0.5f)*section.footprint;
    let tangent=insetProfile(max(distance,0.0f),section.width,depth).yz;
    let normal=grooveNormal(vec3f(section.facing*tangent.x,tangent.y),grooveSlope);
    let ambient=0.65f;
    let diffuse=ambient*sky*(0.5f+0.5f*normal.z)+(1-ambient)*visible*max(dot(normal,light),0);
    let reference=ambient+(1-ambient)*light.z;
    let gain=(diffuse/reference-1)*relief;
    let specular=ceramicEmitter(optics,normal,toLight)*strength*visible;
    let highlight=ceramicHighlight(specular+max(gain,0.0f),frame.hdr);
    let shade=clamp(-gain,0.0f,1.0f);
    lighting+=vec4f(highlight.rgb,highlight.a+shade*(1-highlight.a))*0.25f;
  }
  let face=ceramicFace(optics,in.local-halfSize,halfSize,in.card.xy+halfSize-frame.viewportLight.zw,relief);
  var surface=over(lighting,face);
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
