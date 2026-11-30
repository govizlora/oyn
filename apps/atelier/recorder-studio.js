import { displayWaveWGSL, waveStart, waveWidth } from "./display-wave.js";
import { ceramicGlossyNormalsWGSL } from "../../packages/materials/src/ceramic/effects/ceramic-geometry.ts";
import { darkReflectionWGSL } from "../../packages/materials/src/ceramic/effects/dark-reflection.ts";
import engraved from "./engraving.txt?raw";
import { caps as layout } from "./recorder-parts.js";

const stampBytes = Uint8Array.from(atob(engraved.trim()), (c) =>
  c.charCodeAt(0),
);

// Radial distance and height: almost vertical below the crown; only the foot flares.
const gripSection = [
  [.698, 1], [.723, .989], [.737, .977], [.75, .944],
  [.753, .88], [.773, .22], [.778, .18],
  [.789, .14], [.811, .109], [.852, .082], [.922, .056],
  [1.02, .034], [1.16, .016], [1.33, .005], [1.50, .0008], [1.65, 0],
];
const gripKnots = gripSection.map(([r,z], i, pts) => {
  const secant = (j) => (pts[j+1][1]-pts[j][1])/(pts[j+1][0]-pts[j][0]);
  const tangent = i && i < pts.length-1 ? 2/(1/secant(i-1)+1/secant(i)) : 0;
  return `vec3f(${r.toFixed(7)},${z.toFixed(7)},${tangent.toFixed(7)})`;
});

export const recorderStudio = {
  stampBytes,
  engraving: /* wgsl */ `
struct CeramicOptics {reflection:vec4f,gradient:vec4f}
${darkReflectionWGSL}
${ceramicGlossyNormalsWGSL}
// The socket starts at the aluminum datum. The glass rolls up from its seat
// through a quarter ellipse, becoming flat at that same datum.
// xy: machined wall normal slope; z: coverage of the aluminum above the pocket.
fn panelPocket(p:vec2f,h:vec2f,eye:vec2f,depth:f32,aa:f32)->vec3f{
 let rim=box(p,h,14.0);
 let base=box(p-eye*depth,h-vec2f(.42),13.58);
 let wall=select(vec2f(0),-edgeDir(p,h,14.0)*mix(.12,6.0,smoothstep(0.0,1.4,-rim)),rim<.65);
 return vec3f(wall,clamp(.5+max(rim,base)/aa,0.0,1.0));
}
const seatWidth=1.65;
const glassRoll=5.4;
const seatDepth=2.8;
fn glassPoint(pos:vec2f,h:vec2f,radius:f32,eye:vec2f)->vec2f{
 var q=pos;
 for(var i=0;i<3;i++){
   let t=clamp(1.0+(box(q,h,radius)+seatWidth)/glassRoll,0.0,1.0);
   q=pos-eye*seatDepth*(1.0-sqrt(max(0.0,1.0-t*t)));
 }
 return q;
}
fn gripOffset(p:vec2f,r:f32)->vec2f{
 let vertical=abs(p.y)>abs(p.x);
 let local=select(p,p.yx,vertical);
 let axis=clamp(abs(local.x),r*.22,r*.80)*select(-1.0,1.0,local.x>=0.0);
 let delta=local-vec2f(axis,0.0);
 return select(delta,delta.yx,vertical);
}
// Height and radial derivative share the same smooth section.
fn gripProfile(t:f32)->vec2f{
 let knots=array<vec3f,${gripKnots.length}>(${gripKnots.join(",")});
 if(t<=knots[0].x){return vec2f(1,0);}
 for(var i=1u;i<${gripKnots.length}u;i++){
  let b=knots[i];if(t>b.x){continue;}
  let a=knots[i-1u];let w=b.x-a.x;let u=(t-a.x)/w;
  let dy=b.y-a.y;let c=3.0*dy-w*(2.0*a.z+b.z);let d=w*(a.z+b.z)-2.0*dy;
  return vec2f(a.y+u*(w*a.z+u*(c+u*d)),a.z+u*(2.0*c+3.0*u*d)/w);
 }
 return vec2f(0);
}
fn gripSightline(q:vec2f,dir:vec2f,run:f32,r:f32,radius:f32,rise:f32,level:f32)->f32{
 let caster=gripProfile(length(gripOffset(q+dir*run,r))/radius).x;
 return (caster-level)*rise/max(.00001,run);
}
fn rimReflection(sd:f32,polishWidth:f32,grad:vec2f,H:vec3f,toLight:vec2f,footprint:f32)->f32{
 if(sd>footprint*.5 || sd < -polishWidth-footprint*.5){return 0.0;}
   let mat=CeramicOptics(vec4f(0,2.8,1.35,0),vec4f(0));
   
   var strength=0.0;var covered=0.0;
   for(var i=0;i<6;i++){
     let dist=sd+((f32(i)+.5)/6.0-.5)*footprint;
     if(dist>0.0){continue;}
     covered+=1.0;
     if(dist < -polishWidth){continue;}
     let edge=clamp(1.0+dist/polishWidth,0.0,1.0);
     let normals=ceramicGlossyNormals(grad,edge);
     strength+=darkReflection(mat,grad,edge,smoothstep(0.0,.28,edge),H,toLight,normals[0],normals[1]).a;
   }
   return strength/max(1.0,covered);
}
fn byteAt(pos:vec2i)->f32{
 let xy=clamp(pos,vec2i(0),vec2i(295,107));let i=u32(xy.y*296+xy.x);
 return (f32((stamp[i/4u]>>((i%4u)*8u))&255u)-128.0)/30.0;
}
fn letter(p:vec2f)->f32{
 let t=(vec2f(p.y,-p.x)+vec2f(37,13.5))*4.0-.5;let i=vec2i(floor(t));let a=fract(t);
 return mix(mix(byteAt(i),byteAt(i+vec2i(1,0)),a.x),mix(byteAt(i+vec2i(0,1)),byteAt(i+vec2i(1,1)),a.x),a.y);
}
`,
  hull: /* wgsl */ `fn hull(p:vec2f)->f32{return min(box(p-vec2f(-208.2,0),vec2f(204),33),box(p-vec2f(252.2,0),vec2f(248,204),26));}
`,
  keyShade: /* wgsl */ `${displayWaveWGSL}
// Heights share the DOM keys' travel; project each caster onto the receiving plane.
fn keyShade(p:vec2f,ray:vec2f,level:f32)->f32{
 var visibility=0.0;
 for(var i=0u;i<7u;i++){
  let bits=u32(select(f.geo.w,f.extra.x,i>=4u));
  let travel=f32((bits>>((i%4u)*6u))&63u)*.25;
  let dz=level-travel;if(dz<=.01){continue;}
  let part=array<vec4f,7>(${layout.map(({ centre, shape }) => "vec4f(" + [...centre, shape.size[0] / 2, shape.size[1] / 2].join(",") + ")").join(",")})[i];
  let centre=part.xy;let half=part.zw;
  let corner=array<f32,7>(${layout.map(({ shape }) => shape.corner.toFixed(4)).join(",")})[i];
  if(all(abs(centre-r.pose.xy)<vec2f(.05))){continue;}
  let q=p-centre;
  let direct=occult(box(q+ray*dz,half,corner),max(.5,dz*.29));
  let ambient=occult(box(q,half,corner),max(.5,dz*.95));
  visibility=max(visibility,(direct*.70+ambient*.30)*smoothstep(0.0,4.0,dz));
 }
 return visibility;
}
`,
  ground: /* wgsl */ ` if(k==6.0){
  let contact=occult(hull(world+ray*6.0),7.0);
  let shadow=occult(hull(world+ray*34.0),24.0);
  let opacity=.115*contact+.235*shadow;
  return vec4f(vec3f(.15,.14,.13)*opacity,opacity);
 }
`,
  housings: /* wgsl */ ` if(shaped && r.shape.w>0.0){
  // Mounted hardware belongs to the recorder assembly, not the aluminum stock.

  let mark=world-vec2f(460.2,121);
  if(r.shape.w==2.0 && abs(mark.x)<13.1 && abs(mark.y)<36.8){
   let sd=letter(mark);
   let grad=vec2f(letter(mark+vec2f(.25,0))-letter(mark-vec2f(.25,0)),letter(mark+vec2f(0,.25))-letter(mark-vec2f(0,.25)))*2.0;
   // Shallow cosine-bottomed cut: tangent at both the face and floor.
   let t=clamp(-sd/1.25,0.0,1.0);
   let depth=.44*.5*(1.0-cos(3.141593*t));
   slope-=grad*(.44*1.570796/1.25)*sin(3.141593*t);
   occlusion*=exp(-.19*depth);
  }
  if(r.shape.w==1.0){
   // The charcoal bearing liner sits 2.55 units below the deck; its exposed crescent
   // grows on the near side at the shoulder angle.
   let linerEdge=length(world-eye*2.55-vec2f(-208.2,0))-194.9;
   let liner=clamp(.5-linerEdge/aa,0.0,1.0);
   tint=mix(tint,vec3f(.14,.137,.132),liner);
   gloss=mix(gloss,.025,liner);
   let dist=length(world+ray*14.0-vec2f(-208.2,0))-193.4;
   occlusion*=1.0-.28*occult(dist,6.8)-.13*occult(length(world-vec2f(-208.2,0))-194.4,2.4);
  }else{
   let wp=world-vec2f(218.2,51);
   let kb=panelPocket(wp,vec2f(202,141),eye,13.6,aa);
   slope+=kb.xy;cover*=kb.z;
   let lcd=panelPocket(world-vec2f(218.2,-147),vec2f(202,45),eye,seatDepth,aa);
   slope=(slope+lcd.xy)*lcd.z;
   tint=mix(vec3f(.09,.092,.09),tint,lcd.z);
   gloss=mix(.025,gloss,lcd.z);
   occlusion*=1.0-.065*keyShade(world,ray,16.45);
  }
 }
`,
  wheel: /* wgsl */ ` var gripGlint=0.0;
 if(k==1.0){
  let radius=h.x*.08;let rise=radius*1.28;
  var q=p;
  if(r.pose.w>0.0 && length(gripOffset(p,h.x))<radius*${gripSection.at(-1)[0].toFixed(5)}+length(eye)*rise){
   // Walk from the crown toward the disc to see the near wall at a grazing angle.
   var upper=1.0;
   for(var j=0;j<=16;j++){
    let z=1.0-f32(j)/16.0;
    if(gripProfile(length(gripOffset(p+eye*rise*z,h.x))/radius).x>=z){
     var lo=z;
     for(var b=0;b<6;b++){
      let m=.5*(lo+upper);
      if(gripProfile(length(gripOffset(p+eye*rise*m,h.x))/radius).x>=m){lo=m;}else{upper=m;}
     }
     q=p+eye*rise*lo;break;
    }
    upper=z;
   }
  }
  let delta=gripOffset(q,h.x);let t=length(delta)/radius;
  let section=gripProfile(t);
  slope-=unit(delta)*(rise/radius)*section.y;
  let rimEnd=radius*${gripSection[3][0]};
  let rimWidth=rimEnd-radius*${gripSection[0][0]};
  gripGlint=rimReflection(length(delta)-rimEnd,rimWidth,unit(delta),H,L.xy*120.0,max(.1,fwidth(length(delta))));
  // From this point on the foot, wall or disc, find the highest angle blocked
  // by the same profile used for shading. Compare it to the softbox's angular span.
  let lightXY=rot(lamp.xy-r.pose.xy,-a)-q;
  let lightZ=lamp.z-z-section.x*rise;
  let elevation=atan2(lightZ,max(.001,length(lightXY)));
  let halfAngle=atan2(100.0,length(vec3f(lightXY,lightZ)));
  let reach=(1.0-section.x)*rise/tan(max(.04,elevation-halfAngle));
  if(reach>.001 && length(delta)<radius*${gripSection.at(-1)[0].toFixed(5)}+reach){
   let dir=unit(lightXY);var horizon=0.0;var peak=0.0;
   for(var j=1;j<=24;j++){
    let u=f32(j)/24.0;let run=reach*u*u;
    let angle=gripSightline(q,dir,run,h.x,radius,rise,section.x);
    if(angle>horizon){horizon=angle;peak=u;}
   }
   if(horizon>0.0){
    var lo=max(0.0,peak-1.0/24.0);var hi=min(1.0,peak+1.0/24.0);
    for(var j=0;j<6;j++){
     let u=mix(lo,hi,.333333);let v=mix(lo,hi,.666667);
     let a1=gripSightline(q,dir,reach*u*u,h.x,radius,rise,section.x);
     let a2=gripSightline(q,dir,reach*v*v,h.x,radius,rise,section.x);
     horizon=max(horizon,max(a1,a2));
     if(a1>a2){hi=v;}else{lo=u;}
    }
   }
   let shade=smoothstep(elevation-halfAngle,elevation+halfAngle,atan(horizon));
   occlusion*=1.0-.17*shade;
  }
  tint=vec3f(.795,.792,.785)+grain*.0018;gloss=.098;rough=.258;
 }
`,
  capShade: /* wgsl */ `  if(r.cut.w>0.0){occlusion*=1.0-.27*keyShade(world,ray,travel);}`,
  hardware: /* wgsl */ ` if(k==5.0){
  let q=glassPoint(p,h,r.form.w,eye);
  let sd=box(q,h,r.form.w)+seatWidth;
  let t=clamp(1.0+sd/glassRoll,0.0,.9995);
  let glass=clamp(.5-sd/aa,0.0,1.0);
  let wall=edgeDir(q,h,r.form.w);
  let lens=wall*(seatDepth/glassRoll)*t/sqrt(1.0-t*t);
  slope=lens;cover*=glass;
  tint=vec3f(.104,.118,.122);
  gloss=.23;rough=.28;
 }
 if(k==7.0){
  tint=vec3f(.244,.235,.223);gloss=.035;rough=.52;slope*=-1.0;
  occlusion=1.0-.67*keyShade(world,ray,27.0);
 }
 if(k==8.0){
  let x=clamp(round(p.x/4.0),-2.0,2.0)*4.0;
  let rib=p-vec2f(x,clamp(p.y,-6.0,6.0));
  slope+=unit(rib)*(1.0-smoothstep(.48,1.15,length(rib)))*length(rib);
  tint=vec3f(.746,.742,.733);gloss=.1;rough=.31;
 }
 if(k==9.0){
  tint=select(vec3f(.225,.213,.201),recorderOrange,f.geo.x>0.5);
  slope=-.85*edgeDir(p,h,r.form.w)*roll;rough=.43;gloss=.06;
  let lip=box(p-ray*2.25,h,r.form.w);
  occlusion*=1.0-.23*smoothstep(-1.0,1.3,lip);
 }
`,
  reflections: /* wgsl */ ` var glint=0.0;
 if(k==5.0){
   let q=glassPoint(p,h,r.form.w,eye);
   let sd=box(q,h,r.form.w)+seatWidth;
   let roll=clamp(1.0+sd/glassRoll,0.0,1.0);
   c=mix(c,waveReadout(q,c,lamp.xy-world,aa),mix(1.0,.24,roll*roll));
   glint=rimReflection(sd,2.35,edgeDir(q,h,r.form.w),H,lamp.xy-world,max(.1,fwidth(sd)));
 }
 if(shaped && r.cut.w>0.0 && !skirt){
   glint=rimReflection(d,r.shape.y,edgeDir(p,h,r.form.w),H,L.xy*120.0,max(.1,aa));
 }
 glint=max(glint,gripGlint);
 c=mix(c,select(vec3f(.99,.99,.985),vec3f(.96,.975,.98),k==5.0),glint);
 if(k==5.0){
    let metal=needleSurface(p,eye,L,H,aa);
    let alpha=metal.a+cover*(1.0-metal.a);
    c=mix(c,metal.rgb,metal.a/max(.00001,alpha));
    cover=alpha;
 }
 if(k==1.0){
    let window=normalize(vec3f(rot(vec2f(-.30,-.52),-a),1.0));
    let hFill=normalize(window+Vdir);
    c+=.014*max(N.z,0.0)+.013*pow(max(dot(N,hFill),0.0),18.0);
 }
`,
  bind(
    { element, inputs, signal, requestDraw },
    { form, centre, pitch, mount, parameters },
  ) {
    const off = inputs.pointer.subscribe(requestDraw);
    signal.addEventListener("abort", off, { once: true });
    const toggle =
      form[0] === 9 ? element.closest("label").querySelector("input") : null;
    const key = element.matches(".key") ? element : null;
    const lit = key || form[0] === 1 || form[0] === 8;
    if (lit)
      for (const event of [
        "transitionrun",
        "transitionend",
        "transitioncancel",
        "keydown",
        "keyup",
        "pointerdown",
        "pointerup",
      ])
        element.addEventListener(event, requestDraw, { signal });
    const control =
      key || (lit && element.closest(".bearing, .loop").querySelector("input"));
    if (control)
      for (const event of ["focus", "blur"])
        control.addEventListener(event, requestDraw, { signal });
    const stage = element.closest("main") ?? element;
    const receivers = key || form[0] === 7 || mount === 2;
    const caps = receivers ? [...stage.querySelectorAll(".key")] : [];
    const display = form[0] === 5;
    const reduced = display && matchMedia("(prefers-reduced-motion: reduce)");
    let focus = 0, last = 0, lastTarget = 0, departing = 0, departingWeight = 0;
    function displayFocus(x, y) {
      const needle = parameters.get(25);
      const localX = x - centre[0], localY = y - centre[1];
      const over = Math.abs(localX) < form[1]/2 && Math.abs(localY) < form[2]/2;
      const target = over ? Math.min(1, Math.max(0, (localX/form[1]+.5-waveStart)/waveWidth)) : needle;
      const now = performance.now();
      const step = Math.min(45, now-last);
      last = now;
      if (Math.abs(target-lastTarget) > .5) {
        departing = focus;
        departingWeight = 1-departingWeight;
        focus = target;
      }
      lastTarget = target;
      const decay = reduced.matches ? 0 : Math.exp(-step/62);
      focus = target+(focus-target)*decay;
      departingWeight *= decay;
      if (departingWeight < .001) departingWeight = 0;
      if (Math.abs(target-focus) < .0004) focus = target;
      if (focus !== target || departingWeight) requestDraw();
      return [focus, departing, departingWeight];
    }
    let rect;
    return {
      measure() {
        rect = stage.getBoundingClientRect();
      },
      frame() {
        const state = key
          ? parseFloat(getComputedStyle(key).getPropertyValue("--travel"))
          : Number(toggle?.checked ?? false);
        const fill = lit
          ? Number(getComputedStyle(element).getPropertyValue("--hover-fill"))
          : 0;
        if (
          lit &&
          element.getAnimations().some((a) => a.playState === "running")
        )
          requestDraw();
        const lanes = [0, 0];
        caps.forEach((cap, i) => {
          const depth =
            cap === key
              ? state
              : parseFloat(getComputedStyle(cap).getPropertyValue("--travel"));
          lanes[i >> 2] += Math.round(depth * 4) * 2 ** (6 * (i % 4));
        });
        const s = inputs.pointer.getSnapshot();
        if (!rect || !s.position || !s.inside || !s.visible || !s.focused)
          return [-230, -350, ...(display ? displayFocus(Infinity, Infinity) : [state, ...lanes]), fill];
        const scale = 912.4 / Math.max(1, rect.width);
        let x = (s.position.x - rect.left - rect.width / 2) * scale,
          y =
            ((s.position.y - rect.top - rect.height / 2) * scale) /
            Math.cos(pitch);
        if (pitch) {
          const a = (8 * Math.PI) / 180;
          [x, y] = [
            x * Math.cos(a) - y * Math.sin(a),
            x * Math.sin(a) + y * Math.cos(a),
          ];
        }
        return [
          44 + x,
          y,
          ...(display ? displayFocus(44+x, y) : [state, ...lanes]),
          fill,
        ];
      },
    };
  },
};
