import { createParameters, type Material } from "@oyn/core";
import { parseColor } from "../shared/color.js";
import { frameWGSL } from "../shared/frame.js";

import { pointerLight } from "../shared/pointerLight.js";

export type MachinedProps = {
  color?: string;
  section?: "plate" | "barrel";
  /** Disable the exterior shadow when another surface receives it. */
  castShadow?: boolean;
  finish?: "satin" | "polymer" | "polished" | "glass";
  /** Signed relief as a fraction of the shorter side, from -0.5 to 0.5. */
  relief?: number;
};

const finishes = { satin: 0, polymer: 1, polished: 2, glass: 3 } as const;
const shader = /* wgsl */ `
${frameWGSL}
struct Params { pigment:vec4f, profile:vec4f }
@group(0) @binding(1) var<uniform> params:Params;
fn distanceToEdge(p:vec2f,h:vec2f,r:f32)->f32{
  let q=abs(p)-h+r;
  return length(max(q,vec2f(0)))+min(max(q.x,q.y),0.0)-r;
}
@fragment fn finish(v:VertexOut)->@location(0) vec4f{
  let h=v.card.zw*0.5; let p=v.local-h;
  let r=min(frame.geometry.x,min(h.x,h.y));
  let d=distanceToEdge(p,h,r);
  let aa=max(fwidth(d),0.45);
  let cover=1.0-smoothstep(-aa*0.5,aa*0.5,d);
  let depth=params.profile.x*2.0*min(h.x,h.y);
  let bevel=max(0.85,abs(depth)*select(0.25,0.75,depth<0.0));
  let outward=vec2f(distanceToEdge(p+vec2f(0.5,0),h,r)-distanceToEdge(p-vec2f(0.5,0),h,r),
                    distanceToEdge(p+vec2f(0,0.5),h,r)-distanceToEdge(p-vec2f(0,0.5),h,r));
  // Circular-segment section swept along the centreline of a milled recess.
  let halfWidth=min(h.x,h.y);
  let radius=(halfWidth*halfWidth+depth*depth)/max(0.001,2.0*abs(depth));
  let across=clamp(halfWidth+d,0.0,halfWidth);
  let recessSlope=-across/max(sqrt(max(0.0,radius*radius-across*across)),0.25);
  let slope=select((1.0-smoothstep(0.0,bevel,-d))*sign(depth)*1.8,recessSlope,
    depth<0.0 && params.profile.y==1.0);
  let crown=select(0.0,smoothstep(0.045,0.24,params.profile.x),params.profile.y==2.0);
  let uv=p/max(h,vec2f(0.5));
  let dome=uv/max(sqrt(max(0.045,1.0-dot(uv,uv))),0.18);
  let barrel=vec2f(uv.x/max(0.12,sqrt(max(0.0,1.0-uv.x*uv.x))),0);
  let faceSlope=select(dome*crown,barrel,params.profile.w>0.0);
  let normal=normalize(vec3f(outward*slope+faceSlope,1.0));
  let light=normalize(vec3f(frame.viewportLight.zw-v.local,frame.geometry.w));
  let halfway=normalize(light+vec3f(0,0,1));
  let metal=params.profile.y!=1.0;
  let gloss=select(18.0,58.0,params.profile.y==2.0);
  let spec=pow(max(dot(normal,halfway),0.0),gloss);
  let u=v.local;
  let grain=fract(sin(dot(floor(u*1.6),vec2f(12.9898,78.233)))*43758.54)-0.5;

  let reflected=reflect(-light,normal);
  let silver=0.78-0.30*tanh(5.0*(reflected.y+0.12))+0.19*exp(-7.0*abs(reflected.y-0.85));
  let side=(1.0-smoothstep(0.0,max(0.5,depth*.31),-d))*max(0.0,outward.y)*select(0.0,1.0,depth>0.0);

  let incidence=max(dot(normal,light),0.0);
  let diffuse=0.82+0.18*incidence;
  // A broad studio strip reflected by the brushed face.
  let strip=exp(-dot(reflected.xy*vec2f(0.95,2.8),reflected.xy*vec2f(0.95,2.8)));
  let satin=params.pigment.rgb*(0.73+0.16*incidence+grain*0.008)+0.13*strip;
  let polymer=params.pigment.rgb*diffuse+0.025*spec;
  let body=select(select(satin,polymer,!metal),params.pigment.rgb*silver+0.35*spec,params.profile.y==2.0)-0.12*side;
  let fresnel=0.035+0.965*pow(1.0-max(0.0,normal.z),5.0);
  let glass=params.pigment.rgb+fresnel*(0.12+0.60*spec)+0.012*smoothstep(-0.8,0.8,uv.x+uv.y*0.4+light.x);
  let rgb=select(body,glass,params.profile.y==3.0);
  let z=max(depth,0.0);
  let edge=distanceToEdge(p+light.xy*z/max(light.z,0.35),h,r);
  let shadow=select(0.0,0.40/(1.0+exp(clamp(edge/max(0.35,z*.62),-18.0,18.0)))+0.16*exp(-abs(d)/max(0.35,z*.10)),z>0.0 && params.profile.z>0.0);
  let opacity=params.pigment.a;
  return vec4f(clamp(rgb,vec3f(0),vec3f(1))*cover*opacity,(cover+(1.0-cover)*shadow)*opacity);
}`;

export const machined: Material<MachinedProps> = {
  create(initial) {
    const parameters = createParameters([0, 0, 0, 0, 0, 0, 0, 0]);
    function update({
      color = "#dadbdd",
      finish = "satin",
      relief = 0.025,
      castShadow = true,
      section = "plate",
    }: MachinedProps) {
      if (
        (section !== "plate" && section !== "barrel") ||
        typeof castShadow !== "boolean" ||
        !Number.isFinite(relief) ||
        Math.abs(relief) > 0.5 ||
        !Object.hasOwn(finishes, finish)
      )
        throw Error("Invalid machined finish or relief.");
      const pigment = parseColor(color);
      const changed =
        parameters.get(4) !== Math.fround(relief) ||
        parameters.get(6) !== Number(castShadow);
      pigment.forEach((v, i) => parameters.set(i, v));
      parameters.set(4, relief);
      parameters.set(5, finishes[finish]);
      parameters.set(6, Number(castShadow));
      parameters.set(7, Number(section === "barrel"));
      if (changed) return "layout" as const;
    }
    update(initial);
    const padding = (w: number, h: number) =>
      Math.ceil(
        1 +
          Math.min(w, h) *
            Math.max(0, parameters.get(4)) *
            parameters.get(6) *
            4,
      );
    return {
      shader,
      parameters,
      passes: ["finish"],
      update,
      measurePadding(w, h) {
        const pad = padding(w, h);
        return { x: pad, y: pad };
      },
      bind(context) {
        const { element } = context,
          light = pointerLight(context);
        let radius = "0px";
        return {
          measure() {
            radius = getComputedStyle(element).borderTopLeftRadius;
          },
          frame(f) {
            const [x, y, z] = light(f, padding(f.width, f.height));
            const r =
              parseFloat(radius) *
              (radius.endsWith("%") ? Math.min(f.width, f.height) / 100 : 1);
            return [x, y, r, z];
          },
        };
      },
    };
  },
};
