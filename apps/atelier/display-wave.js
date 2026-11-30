export const barCount = 90;
export const waveStart = .302;
export const waveWidth = .623;
export const orange = "#e47742";
const rgb = orange.slice(1).match(/../g).map(hex => (parseInt(hex, 16) / 255).toFixed(6));

export function samplePeaks(samples) {
  const peaks = new Float32Array(barCount);
  for (let j = 0; j < samples.length; j++) {
    const i = Math.floor(j * barCount / samples.length);
    peaks[i] = Math.max(peaks[i], Math.abs(samples[j]));
  }
  const max = Math.max(.0001, ...peaks);
  return peaks.map(v => v / max);
}

export const displayWaveWGSL = /* wgsl */ `
const recorderOrange=vec3f(${rgb.join(",")});
const barCount=${barCount};
const waveLeft=404.0*(${waveStart}-.5);
const waveSpan=404.0*${waveWidth};
const barPitch=waveSpan/f32(barCount);
fn waveBar(i:i32,focus:f32)->vec4f {
 let x=(f32(i)+.5)/f32(barCount);
 let d=(x-focus)/.092;
 let lift=exp(-.5*d*d);
 let peak=bitcast<f32>(stamp[u32(i)]);
 return vec4f(waveLeft+x*waveSpan,-7.0*lift,
              (.95+21.0*peak)*(1.0+.16*lift),6.5*lift);
}
fn waveDistance(p:vec2f,bar:vec4f)->f32{
 let q=p-bar.xy;
 return length(vec2f(q.x,q.y-clamp(q.y,-bar.z+.85,bar.z-.85)))-.85;
}
fn waveReadout(p:vec2f,base:vec3f,light:vec2f,aa:f32)->vec3f {
 let needle=waveLeft+r.textureMode.y*waveSpan;
 var ink=mix(base,recorderOrange,.9*clamp(.5+(.64-abs(p.x-needle))/aa,0.0,1.0));
 let index=i32(floor((p.x-waveLeft)/barPitch));
 let i=clamp(index,0,barCount-1);
 let bar=waveBar(i,f.geo.x);
 let face=clamp(.5-waveDistance(p,bar)/aa,0.0,1.0);
 let ray=light/(455.0-50.0);
 let span=i32(ceil((abs(ray.x)*6.5+3.0)/barPitch));
 var floorShadow=0.0;var faceShadow=0.0;
 for(var j=max(0,index-span);j<=min(barCount-1,index+span);j++){
   let other=waveBar(j,f.geo.x);
   let z=other.w;
   floorShadow=max(floorShadow,occult(waveDistance(p+ray*z,other),.5+.24*z)*smoothstep(0.0,2.0,z));
   let dz=z-bar.w;
   if(dz>0.0 && j!=i){
    faceShadow=max(faceShadow,occult(waveDistance(p+ray*dz,other),.4+.24*dz)*smoothstep(0.0,1.0,dz));
   }
 }
 return mix(ink*(1.0-.52*floorShadow),vec3f(.76,.82,.82)*(1.0-.45*faceShadow),face);
}
`;
