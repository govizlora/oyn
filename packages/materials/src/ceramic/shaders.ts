import { groundFrostWGSL } from "./optics.js";
import { insetSurfaceWGSL } from "./inset.js";
import { frameWGSL } from "../shared/frame.js";
import { geometryWGSL } from "./effects/geometry.js";
import { shadowWGSL } from "./effects/shadow.js";
import { ceramicLightingWGSL } from "./effects/ceramic-lighting.js";
import { ceramicGeometryWGSL } from "./effects/ceramic-geometry.js";
import { joinedGeometryWGSL } from "./effects/joined-geometry.js";
export const ceramicWGSL = /* wgsl */ `
${frameWGSL}
${geometryWGSL}
${ceramicLightingWGSL}
${ceramicGeometryWGSL}
alias Parameters = CeramicOptics;
@group(0) @binding(1) var<uniform> material: Parameters;
${joinedGeometryWGSL}
${shadowWGSL}
fn ceramicGeometry(in:VertexOut)->CeramicGeometry {
 let halfSize=in.card.zw*0.5;let p=in.local-halfSize;
 let outline=ceramicOutline(halfSize);
 let width=max(material.shape.z,0.0001);
 let exposure=smoothstep(0.0f,width,max(0,material.shape.y));
 return roundedCeramicGeometry(p,halfSize,outline,material.shape.z,exposure,ceramicRelief(material.shape.y),in.card.xy+halfSize);
}
${insetSurfaceWGSL}
${groundFrostWGSL}
@fragment fn surface(in:VertexOut)->@location(0) vec4f {
 let joins=frame.backlight.zw;
 if(material.shape.y<0){
   let section=insetCeramicSection(in);
   let inset=insetCeramic(in,section,material,vec2f(0));
   if(any(joins!=vec2f(0))){return shadeCeramicGroove(inset,ceramicGeometry(in),in,section);}
   return inset;
 }
 let g=ceramicGeometry(in);
 var face=lightCeramic(material,g,frame.viewportLight.zw,ceramicRelief(material.shape.y));
 if(any(joins!=vec2f(0))){face=shadeCeramicGroove(face,g,in,InsetSection());}
 let b=in.card.zw*0.5;
 let shadow=ceramicShadow(in.local-b,in.card.xy+b-frame.viewportLight.zw,material.shape.y,material.shadow,material.optics.x);
 // Only the receiver outside the silhouette can see this surface's shadow,
 // even when the surface has no pigment of its own.
 let frost=groundFrost(in.local-b,geometryShadowDistance(in.local-b),material.shape.y,material.reflection.w,material.optics.z);
 return face+over(vec4f(frost),shadow)*(1-max(g.coverage,face.a));
}
`;
