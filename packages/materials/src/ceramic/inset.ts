// One tangent profile: a small circular lip turns the top plane into the
// concave wall; the wall then eases back to the horizontal floor.
const wallAngle = (50 * Math.PI) / 180;
const curve = 2;
const lipRadius = 1.25;
let slope = 0;
for (let i = 0; i < 256; i++)
  slope += Math.tan(wallAngle * ((i + 0.5) / 256) ** curve) / 256;
export const insetWallSlope = slope;

export const insetSurfaceWGSL = /* wgsl */ `
fn insetProfileAngle(distance:f32,depth:f32)->f32 {
  // Reserve at least half the depth for the concave wall. The circular arc
  // obeys x=R*sin(angle), z=R*(1-cos(angle)); both joins share a tangent.
  let radius=min(${lipRadius},depth*0.5f/${1 - Math.cos(wallAngle)});
  let lipWidth=radius*${Math.sin(wallAngle)};
  let lipDepth=radius*${1 - Math.cos(wallAngle)};
  let wallWidth=(depth-lipDepth)/${insetWallSlope};
  if(distance<lipWidth){
    return asin(clamp(distance/max(radius,0.0001f),0.0f,${Math.sin(wallAngle)}));
  }
  let edge=1-clamp((distance-lipWidth)/max(wallWidth,0.0001f),0.0f,1.0f);
  return ${wallAngle}*pow(edge,${curve}.0f);
}
struct InsetSection { distance:f32, footprint:f32, mask:f32, facing:vec2f }
fn insetCeramicSection(in:VertexOut)->InsetSection {
  let halfSize=in.card.zw*0.5;
  let p=in.local-halfSize;
  let outline=ceramicOutline(halfSize);
  let d=roundedRect(p-outline.offset,outline.halfSize,outline.radius);
  let facing=-gradient(p-outline.offset,outline.halfSize,outline.radius);
  return InsetSection(d,max(fwidth(d),0.0001f),surfaceMask(d),facing);
}
fn insetCeramic(in:VertexOut,section:InsetSection,material:CeramicOptics,grooveSlope:vec2f)->vec4f {
  let depth=-material.shape.y;
  let toLight=frame.viewportLight.zw-(in.card.xy+in.local);
  let light=normalize(vec3f(toLight,material.reflection.x));
  let glossy=material.optics.x;
  let strength=mix(1.0f,material.reflection.y,glossy);
  // Integrate radiance, not normals: a subpixel lip must not flicker as its
  // narrow reflection crosses pixel centers. No extra outline or surface pass.
  let relief=ceramicRelief(depth);
  var lighting=vec4f(0);
  for(var i=0;i<4;i++){
    let distance=-section.distance+((f32(i)+0.5f)/4.0f-0.5f)*section.footprint;
    let angle=insetProfileAngle(distance,depth)*relief;
    let normal=grooveNormal(vec3f(section.facing*sin(angle),cos(angle)),grooveSlope);
    let band=length(normal.xy);
    let direction=dot(normal.xy,light.xy)/max(band,0.0001f);
    let diffuse=pow(max(direction,0),2.14f);
    let backlit=smoothstep(0.0f,0.8f,-direction);
    let specular=ceramicEmitter(material,normal,toLight)*strength;
    let highlight=ceramicHighlight(specular+0.15f*diffuse*band*1.2f*strength*relief,frame.hdr);
    let shade=band*(0.05f+0.2f*backlit)*relief;
    lighting+=vec4f(highlight.rgb,highlight.a+shade*(1-highlight.a))*0.25f;
  }
  let contrast=min(depth*mix(0.006f,0.012f,material.shape.w),0.12f)*relief;
  let depthTint=vec4f(vec3f(material.shape.w),1)*contrast;
  let halfSize=in.card.zw*0.5f;
  let face=ceramicFace(material,in.local-halfSize,halfSize,in.card.xy+halfSize-frame.viewportLight.zw,relief);
  var surface=over(lighting,over(depthTint,face));
  if(material.wallLight.x>0){
    let local=in.local/(in.card.zw*0.5f)-1.0f;
    let distance=-section.distance;
    let band=exp(-distance*distance/36.0f)*smoothstep(0.0f,1.0f,distance);
    let ends=1.0f-smoothstep(0.0f,0.7f,abs(local.x-material.wallLight.y));
    let strength=mix(0.85f,0.22f,material.shape.w);
    let glow=strength*band*ends*smoothstep(0.0f,0.55f,local.y);
    surface=over(ceramicHighlight(glow,frame.hdr),surface);
  }
  return surface*section.mask;
}
`;
