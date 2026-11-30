(function(){const r=document.createElement("link").relList;if(r&&r.supports&&r.supports("modulepreload"))return;for(const t of document.querySelectorAll('link[rel="modulepreload"]'))a(t);new MutationObserver(t=>{for(const n of t)if(n.type==="childList")for(const o of n.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&a(o)}).observe(document,{childList:!0,subtree:!0});function i(t){const n={};return t.integrity&&(n.integrity=t.integrity),t.referrerPolicy&&(n.referrerPolicy=t.referrerPolicy),t.crossOrigin==="use-credentials"?n.credentials="include":t.crossOrigin==="anonymous"?n.credentials="omit":n.credentials="same-origin",n}function a(t){if(t.ep)return;t.ep=!0;const n=i(t);fetch(t.href,n)}})();function Ge(e,r,i){const a=new AbortController,t={signal:a.signal};let n=null,o=null;function h(p){const u=e.clientWidth/2,y=p.offsetX-u,v=p.offsetY-e.clientHeight/2,q=Math.hypot(y,v);return{inside:q<=u,angle:q<1?null:Math.atan2(v,y)*180/Math.PI}}function c(p){p.pointerId===n&&(n=o=null,i.release(),e.removeAttribute("data-held"),e.hasPointerCapture(p.pointerId)&&e.releasePointerCapture(p.pointerId))}function s(p){if(p.pointerId!==n)return;const{inside:u,angle:y}=h(p);if(!u){c(p);return}if(y!==null&&o!==null){const v=(y-o+540)%360-180;v&&i.turn(v)}o=y}e.addEventListener("pointerdown",p=>{if(r.disabled||n!==null||p.button!==0||!p.isPrimary)return;const{inside:u,angle:y}=h(p);u&&(p.preventDefault(),i.hold(),r.focus({preventScroll:!0}),n=p.pointerId,o=y,e.setPointerCapture(n),e.setAttribute("data-held",""))},t),e.addEventListener("pointermove",s,t);for(const p of["pointerup","pointercancel","lostpointercapture"])e.addEventListener(p,c,t);return()=>{n!==null&&c({pointerId:n}),a.abort()}}const T=90,ie=.302,oe=.623,ye="#e47742",Je=ye.slice(1).match(/../g).map(e=>(parseInt(e,16)/255).toFixed(6));function he(e){const r=new Float32Array(T);for(let a=0;a<e.length;a++){const t=Math.floor(a*T/e.length);r[t]=Math.max(r[t],Math.abs(e[a]))}const i=Math.max(1e-4,...r);return r.map(a=>a/i)}const Ne=`
const recorderOrange=vec3f(${Je.join(",")});
const barCount=${T};
const waveLeft=404.0*(${ie}-.5);
const waveSpan=404.0*${oe};
const barPitch=waveSpan/f32(barCount);
const reachBars=4.25;
const maxDepth=4.0;
fn magnification(depth:f32)->f32{return 1.0+.46*depth/maxDepth;}
fn localLift(x:f32,focus:f32)->f32 {
 return 1.0-smoothstep(0.0,reachBars,abs(x-focus)*f32(barCount));
}
fn waveBar(i:i32)->vec4f {
 let x=(f32(i)+.5)/f32(barCount);
 let depth=maxDepth*mix(localLift(x,f.geo.x),localLift(x,f.geo.w),f.extra.x);
 let peak=bitcast<f32>(stamp[u32(i)]);
 return vec4f(waveLeft+x*waveSpan,-1.35*depth/maxDepth,
              (.95+21.0*peak)*magnification(depth),depth);
}
fn waveDistance(p:vec2f,bar:vec4f)->f32{
 if(bar.z<0.0){return 10000.0;}
 let q=p-bar.xy;
 let radius=.85*magnification(bar.w);
 return length(vec2f(q.x,q.y-clamp(q.y,-bar.z+radius,bar.z-radius)))-radius;
}
// A bent strip: a flat crown, quarter-round returns and feet at the two ends.
const needleUnder=maxDepth+1.2;
const needleTop=needleUnder+1.5;
const needleEnd=44.0;
const needleBend=3.2;
const needleHalfWidth=.675;
fn needleLocal(p:vec2f)->vec2f{return p-vec2f(waveLeft+r.textureMode.y*waveSpan,0);}
fn needleSlice(p:vec2f,z:f32)->f32{
 let outer=needleEnd-needleBend+sqrt(max(0.0,needleBend*needleBend-pow(max(0.0,z-(needleTop-needleBend)),2.0)));
 let lip=.16;
 let dz=clamp(z-(needleTop-lip),0.0,lip);
 let w=needleHalfWidth-lip+sqrt(max(0.0,lip*lip-dz*dz));
 let outside=box(p,vec2f(w,outer),.32);
 if(z>=needleUnder){return outside;}
 let innerR=needleBend-(needleTop-needleUnder);
 let y=needleEnd-needleBend+sqrt(max(0.0,innerR*innerR-pow(max(0.0,z-(needleTop-needleBend)),2.0)));
 return max(outside,y-abs(p.y));
}
fn needleShadow(pos:vec2f,ray:vec2f,level:f32)->f32{
 let p=needleLocal(pos);
 if(abs(p.x)>needleHalfWidth+(abs(ray.x)+.25)*needleTop+1.0){return 0.0;}
 var shade=0.0;
 for(var j=0;j<=8;j++){
  let z=needleTop*f32(j)/8.0;let dz=z-level;
  if(dz<=0.0){continue;}
  shade=max(shade,occult(needleSlice(p+ray*dz,z),.35+.18*dz));
 }
 return shade;
}
fn needleSurface(pos:vec2f,eye:vec2f,L:vec3f,H:vec3f,aa:f32)->vec4f{
 let p=needleLocal(pos);
 if(abs(p.x)>needleHalfWidth+abs(eye.x)*needleTop+aa){return vec4f(0);}
 var coverage=0.0;var color=vec3f(0);
 for(var j=0;j<=16;j++){
  let u=f32(j)/16.0;let z=needleTop*(1.0-pow(1.0-u,2.0));
  let q=p+eye*z;let sd=needleSlice(q,z);
  let mask=clamp(.5-sd/aa,0.0,1.0);
  let side=clamp((abs(q.x)-(needleHalfWidth-.19))/.19,0.0,1.0);
  let bend=clamp((abs(q.y)-(needleEnd-needleBend))/needleBend,0.0,1.0);
  let xy=vec2f(sign(q.x)*side,sign(q.y)*bend);
  let normal=normalize(vec3f(xy,sqrt(max(.004,1.0-dot(xy,xy)))));
  let finish=recorderOrange*(.66+.38*max(0.0,dot(normal,L)))+vec3f(.28)*pow(max(0.0,dot(normal,H)),54.0);
  // Keep the nearest covered layer without accumulating opacity at the silhouette.
  color=mix(color,finish,mask/max(mask,coverage+.00001));
  coverage=max(coverage,mask);
 }
 return vec4f(color,coverage);
}
fn waveReadout(p:vec2f,base:vec3f,light:vec2f,aa:f32)->vec3f {
 let index=i32(floor((p.x-waveLeft)/barPitch));
 let i=clamp(index,0,barCount-1);
 let bar=waveBar(i);
 let face=clamp(.5-waveDistance(p,bar)/aa,0.0,1.0);
 let ray=light/(455.0-50.0);

 var floorShadow=0.0;var faceShadow=0.0;
 for(var side=0;side<select(1,2,f.extra.x>0.0);side++){
 let focusIndex=select(f.geo.x,f.geo.w,side==1)*f32(barCount)-.5;
 for(var j=max(0,i32(ceil(focusIndex-reachBars)));j<=min(barCount-1,i32(floor(focusIndex+reachBars)));j++){
   let other=waveBar(j);
   let z=other.w;
   floorShadow=max(floorShadow,occult(waveDistance(p+ray*z,other),.45+.066*z)*smoothstep(0.0,2.0,z));
   let dz=z-bar.w;
   if(dz>0.0 && j!=i){
    faceShadow=max(faceShadow,occult(waveDistance(p+ray*dz,other),.4+.066*dz)*smoothstep(0.0,1.0,dz));
   }
 }
 }
 floorShadow=max(floorShadow,needleShadow(p,ray,0.0)*.8);
 faceShadow=max(faceShadow,needleShadow(p,ray,bar.w)*.8);
 return mix(base*(1.0-.82*floorShadow),vec3f(.76,.82,.82)*(1.0-.65*faceShadow),face);
}
`;function Ke(e){if(!e.length||e.length%4||!e.every(t=>Number.isFinite(t)&&Number.isFinite(Math.fround(t))))throw Error("Parameters must be finite f32 values in groups of four.");const r=new Float32Array(e),i=new Set;let a=0;return{get version(){return a},get length(){return r.length},get(t){return r[t]},snapshot(){return r.slice()},set(t,n){if(!Number.isInteger(t)||t<0||t>=r.length||!Number.isFinite(n)||!Number.isFinite(Math.fround(n)))throw Error("Invalid parameter update.");r[t]!==Math.fround(n)&&(r[t]=n,a++,i.forEach(o=>o()))},subscribe(t){return i.add(t),()=>{i.delete(t)}}}}function He(e){const r=e.document;let i=Object.freeze({position:null,inside:!1,focused:r.hasFocus(),visible:!r.hidden});const a=new Set;let t;function n(c){i=Object.freeze({...i,...c}),a.forEach(s=>s())}function o(){i=Object.freeze({...i,focused:r.hasFocus(),visible:!r.hidden});const c=v=>n({position:Object.freeze({x:v.clientX,y:v.clientY}),inside:!0}),s=v=>{v.relatedTarget||n({inside:!1})},p=()=>n({focused:!1}),u=()=>n({focused:!0}),y=()=>n({visible:!r.hidden});return e.addEventListener("pointermove",c),r.addEventListener("pointerout",s),e.addEventListener("blur",p),e.addEventListener("focus",u),r.addEventListener("visibilitychange",y),()=>{e.removeEventListener("pointermove",c),r.removeEventListener("pointerout",s),e.removeEventListener("blur",p),e.removeEventListener("focus",u),r.removeEventListener("visibilitychange",y)}}return{inputs:{pointer:{getSnapshot:()=>i,subscribe(c){const s=()=>c();return a.add(s),t||(t=o()),()=>{a.delete(s),a.size||(t?.(),t=void 0)}}}},dispose(){t?.(),t=void 0,a.clear()}}}function Se(e){const r=e.createBindGroupLayout({entries:[0,1].map(n=>({binding:n,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}))}),i=e.createBindGroupLayout({entries:[...[0,1].map(n=>({binding:n,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}})),{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),a=e.createPipelineLayout({bindGroupLayouts:[i]}),t=e.createPipelineLayout({bindGroupLayouts:[r]});return{layout:r,dataLayout:i,pipelineLayout:t,dataPipelineLayout:a}}function Oe(e,r,i){const{pipelineLayout:a,dataPipelineLayout:t}=i,n=new Map;function o(h){const c=JSON.stringify([h.shader,h.passes,!!h.data]);let s=n.get(c);if(!s){if(!h.passes.length)throw Error("MaterialInstance requires at least one fragment pass.");const p=e.createShaderModule({code:h.shader});s=h.passes.map(u=>e.createRenderPipeline({layout:h.data?t:a,vertex:{module:p,entryPoint:"vertex"},primitive:{topology:"triangle-list"},fragment:{module:p,entryPoint:u,targets:[{format:r,blend:{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]}})),n.set(c,s)}return s}return{get:o,clear:()=>n.clear()}}function ke(e){const r=new Map;function i(t){let n=r.get(t);if(!n){if(!t.bytes.byteLength||t.bytes.byteLength%4||t.bytes.byteLength>e.limits.maxStorageBufferBindingSize)throw Error("Invalid static material data size.");const o=e.createBuffer({size:t.bytes.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(o,0,t.bytes),n={buffer:o,refs:0},r.set(t,n)}return n.refs++,n.buffer}function a(t){if(!t)return;const n=r.get(t);--n.refs===0&&(n.buffer.destroy(),r.delete(t))}return{retain:i,drop:a}}async function Pe(e,r=!1){const i=await navigator.gpu?.requestAdapter();if(!i)throw Error("WebGPU unavailable; native CSS remains active.");const a=await i.requestDevice({requiredLimits:{maxTextureDimension2D:i.limits.maxTextureDimension2D}});let t=!1;a.lost.then(d=>{t||e(Error(`Surface GPU device lost: ${d.message}`))}),a.addEventListener("uncapturederror",d=>{t||e(d.error)});let n=!1;if(r){const d=document.createElement("canvas").getContext("webgpu");d?.getConfiguration&&(d.configure({device:a,format:"rgba16float",toneMapping:{mode:"extended"}}),n=d.getConfiguration()?.toneMapping?.mode==="extended",d.unconfigure())}const o=n?"rgba16float":navigator.gpu.getPreferredCanvasFormat(),h=Se(a),{layout:c,dataLayout:s}=h,{retain:p,drop:u}=ke(a);function y(d,j,m){const V=[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:j}}];return m&&V.push({binding:2,resource:{buffer:p(m)}}),a.createBindGroup({layout:m?s:c,entries:V})}const v=Oe(a,o,h),q=new Set;function Z(d){if(d>a.limits.maxUniformBufferBindingSize)throw Error("MaterialInstance parameter block exceeds GPU limit.");return a.createBuffer({size:d,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}function X(d,j){const m=d.getContext("webgpu");if(!m)throw Error("Surface WebGPU canvas unavailable.");const V=v.get(j),G=Z(64),J=Z(j.parameters.length*4),b=y(G,J,j.data),g={context:m,frame:G,parameters:J,bind:b,pipelines:V,shader:j.shader,passes:j.passes,data:j.data};return q.add(g),m.configure({device:a,format:o,alphaMode:"premultiplied",...n&&{toneMapping:{mode:"extended"}}}),g}function x(d){u(d.data),d.context.unconfigure(),d.frame.destroy(),d.parameters.destroy(),q.delete(d)}function z(d){if(!d.length||t)return;const j=a.createCommandEncoder();for(const{target:m,material:V,frame:G}of d){(m.shader!==V.shader||m.passes!==V.passes||!!m.data!=!!V.data)&&(m.pipelines=v.get(V),m.shader=V.shader,m.passes=V.passes);const J=V.parameters.length*4;if(m.data!==V.data||J!==m.parameters.size){J!==m.parameters.size&&(m.parameters.destroy(),m.parameters=Z(J));const g=y(m.frame,m.parameters,V.data);u(m.data),m.data=V.data,m.bind=g}(!m.uploadedFrame||G.some((g,f)=>g!==m.uploadedFrame[f]))&&(a.queue.writeBuffer(m.frame,0,G),m.uploadedFrame?m.uploadedFrame.set(G):m.uploadedFrame=G.slice()),(m.uploadedParameters!==V.parameters||m.uploadedVersion!==V.parameters.version)&&(a.queue.writeBuffer(m.parameters,0,V.parameters.snapshot()),m.uploadedParameters=V.parameters,m.uploadedVersion=V.parameters.version);const b=j.beginRenderPass({colorAttachments:[{view:m.context.getCurrentTexture().createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}]});b.setBindGroup(0,m.bind);for(const g of m.pipelines)b.setPipeline(g),b.draw(6);b.end()}a.queue.submit([j.finish()])}function F(){t||(t=!0,q.forEach(x),v.clear(),a.destroy())}return{createTarget:X,release:x,draw:z,dispose:F,limit:a.limits.maxTextureDimension2D}}function Ue(e){const r=e.element,i=r.style.position,a=r.style.isolation,t=getComputedStyle(r).position==="static";t&&(r.style.position="relative"),r.style.isolation="isolate";const n=document.createElement("span");n.dataset.oynLayer="",n.setAttribute("aria-hidden","true"),n.style.cssText="position:absolute;inset:0;display:block;pointer-events:none;z-index:-1;contain:layout;";const o=document.createElement("canvas");o.dataset.oynCanvas="",o.setAttribute("aria-hidden","true"),o.style.cssText="position:absolute;pointer-events:none;display:block;",n.append(o),r.append(n);function h(){r.toggleAttribute("data-oyn-active",!0)}let c,s=0,p=0,u={x:0,y:0};function y(Z){if(r.lastChild!==n&&r.append(n),s=r.offsetWidth,p=r.offsetHeight,c=void 0,u=e.material.measurePadding(s,p),![u.x,u.y].every(d=>Number.isFinite(d)&&d>=0))throw Error("Invalid material padding.");const X=s+2*u.x,x=p+2*u.y,z=Math.max(1,Math.ceil(X*devicePixelRatio)),F=Math.max(1,Math.ceil(x*devicePixelRatio));if(Math.max(z,F)>Z)throw Error(`Surface canvas ${z} × ${F} exceeds GPU limit ${Z}.`);o.width!==z&&(o.width=z),o.height!==F&&(o.height=F),o.style.width=`${X}px`,o.style.height=`${x}px`,o.style.left=`${-u.x-r.clientLeft}px`,o.style.top=`${-u.y-r.clientTop}px`}function v(Z,X){(!c||X)&&(c=o.getBoundingClientRect());const x=c;if(!r.isConnected||!s||!p||!x.width||!x.height)return null;const z=s+2*u.x,F=p+2*u.y,d=Z?.frame?.({element:r,width:s,height:p,toLocal:j=>({x:(j.x-x.left)*z/x.width,y:(j.y-x.top)*F/x.height})})??[0,0,0];if(d.length!==3&&d.length!==4&&d.length!==6||!d.every(j=>Number.isFinite(j)&&Number.isFinite(Math.fround(j))))throw Error("Invalid material frame inputs.");return new Float32Array([z,F,d[0],d[1],u.x,u.y,s,p,d[2],o.width/z,o.height/F,d[3]??0,d[4]??0,d[5]??0,0,0])}function q(){r.removeAttribute("data-oyn-active"),n.remove(),o.width=o.height=0,t&&r.style.position==="relative"&&(r.style.position=i),r.style.isolation==="isolate"&&(r.style.isolation=a)}return{canvas:o,measure:y,frame:v,activate:h,dispose:q}}function Me(){const e=new Map;let r,i=!1,a;const t={entries:e,get failed(){return i},fail(n){if(!i){i=!0,t.stop();for(const o of[...e.values()])o.dispose?.();console.error(n)}},start(n=!1,o){if(!(r||i))try{const h=n?matchMedia("(dynamic-range: high)"):null,c=()=>{t.stop(),t.start(n,o)};h?.addEventListener("change",c),a=()=>h?.removeEventListener("change",c),r=Ce(e,t.fail,h?.matches??!1,o)}catch(h){t.fail(h)}},stop(){a?.(),a=void 0;const n=r;r=void 0,n?.dispose()},requestMeasure(){r?.requestMeasure()},requestDraw(){r?.requestDraw()},release(n){r?.release(n)}};return t}function Ce(e,r,i,a){let t,n=!1,o=0,h=!0,c=!0;const s=a?void 0:He(window),p=a??s.inputs,u=new Map;function y(){!n&&t&&!o&&(o=requestAnimationFrame(z))}function v(){h=!0,c=!0,y()}function q(){c=!0,y()}function Z(b){b.output&&(b.output.presentation.dispose(),t?.release(b.output.target),b.output=void 0)}function X(b){Z(b);const g=b.binding;b.binding=void 0;try{b.controller.abort(),g?.dispose?.()}finally{b.unsubscribe(),F.unobserve(b.mesh.element)}}function x(b){const g=u.get(b.element);if(g?.mesh===b){u.delete(b.element);try{X(g)}catch(f){r(f)}}}function z(){if(o=0,!(n||!t))try{for(const[g,f]of u)(e.get(g)!==f.mesh||!g.isConnected)&&(u.delete(g),X(f));for(const[g,f]of e){if(!g.isConnected)continue;let l=u.get(g),L=h;if(l){let Y=!1;l.binder!==f.material.bind&&(l.controller.abort(),l.binding?.dispose?.(),l.binding=void 0,l.controller=new AbortController,l.binder=f.material.bind,l.binding=f.material.bind?.({element:g,signal:l.controller.signal,inputs:p,requestDraw:q,requestMeasure:v}),Y=!0),(h||Y)&&l.binding?.measure?.();const W=l.binding?.material??f.material,w=l.material!==W||l.parameters!==W.parameters;w&&(l.unsubscribe(),l.material=W,l.parameters=W.parameters,l.unsubscribe=W.parameters.subscribe(y)),L||=Y||w}else{const Y=new AbortController;let W;try{W=f.material.bind?.({element:g,signal:Y.signal,inputs:p,requestDraw:q,requestMeasure:v}),W?.measure?.();const w=W?.material??f.material;l={controller:Y,binding:W,binder:f.material.bind,mesh:f,material:w,parameters:w.parameters,unsubscribe:w.parameters.subscribe(y)},u.set(g,l),F.observe(g)}catch(w){throw Y.abort(),W?.dispose?.(),w}}if(!l.material.passes.length){Z(l);continue}if(l.output)L&&l.output.presentation.measure(t.limit);else{const Y=l,W=Ue({element:g,get material(){return Y.material}});try{W.measure(t.limit),l.output={presentation:W,target:t.createTarget(W.canvas,l.material)}}catch(w){throw W.dispose(),w}}}h=!1,d.takeRecords();const b=[];for(const g of u.values()){if(!g.output)continue;const{target:f,presentation:l}=g.output,L=l.frame(g.binding,c);L&&b.push({target:f,material:g.material,frame:L,presentation:l})}c=!1,t.draw(b);for(const g of b)g.presentation.activate()}catch(b){r(b)}}const F=new ResizeObserver(v),d=new MutationObserver(v);d.observe(document.body,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["style","class","open","hidden"]}),window.addEventListener("scroll",q,!0),window.addEventListener("resize",v),window.addEventListener("transitionend",v,!0),window.addEventListener("animationend",v,!0);let j;function m(){j?.removeEventListener("change",V),j=matchMedia(`(resolution: ${devicePixelRatio}dppx)`),j.addEventListener("change",V)}function V(){m(),v()}m();function G(){if(n)return;n=!0,cancelAnimationFrame(o),d.disconnect(),F.disconnect(),window.removeEventListener("scroll",q,!0),window.removeEventListener("resize",v),window.removeEventListener("transitionend",v,!0),window.removeEventListener("animationend",v,!0),j.removeEventListener("change",V);const b=[];u.forEach(g=>{try{X(g)}catch(f){b.push(f)}}),u.clear(),s?.dispose(),t?.dispose(),b.forEach(g=>console.error(g))}const J=b=>{n||r(b)};return Pe(J,i).then(b=>{if(n){b.dispose();return}t=b,y()}).catch(J),{requestMeasure:v,requestDraw:y,release:x,dispose:G}}function Ie(e,{material:r,props:i}){let a=i;const t=new Map;return{bind(n){if(!n||e.failed)return;if(e.entries.has(n)){e.fail(new Error("Surface target already has an active binding; compose one material owner per element.",{cause:n}));return}let o;try{o=r.create(a)}catch(s){e.fail(s);return}const h={element:n,material:o,dispose:c};t.set(n,{mesh:h,instance:o}),e.entries.set(n,h),e.requestMeasure();function c(){if(t.get(n)?.mesh===h){t.delete(n),e.entries.get(n)===h&&e.entries.delete(n),e.release(h);try{o.dispose?.()}catch(s){e.fail(s)}e.requestMeasure()}}return c},update(n){if(a=n,!e.failed)try{for(const{instance:o}of t.values()){const h=o.update?.(n);h==="layout"?e.requestMeasure():h==="draw"&&e.requestDraw()}}catch(o){e.fail(o)}}}}const be=new WeakMap,Re={bytes:new Uint8Array(4)};function Te(e,r){let i=be.get(e);if(i||be.set(e,i=new Map),!i.has(r)){const a=r?.length??0,t=new Float32Array([...e.edge,...e.slope]),n=new Uint8Array(a+t.byteLength);r&&n.set(r),n.set(new Uint8Array(t.buffer),a),i.set(r,{bytes:n})}return i.get(r)}const Be=e=>`
struct Frame { viewport:vec4f, rect:vec4f, geo:vec4f, extra:vec4f }
struct Recipe {form:vec4f,pose:vec4f,shape:vec4f,cut:vec4f,color:vec4f,optics:vec4f,textureMode:vec4f}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<uniform> r:Recipe;
@group(0) @binding(2) var<storage,read> stamp:array<u32>;
struct V{@builtin(position) pos:vec4f,@location(0) p:vec2f}
@vertex fn vertex(@builtin(vertex_index) i:u32)->V {
 let u=array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(0,1),vec2f(0,1),vec2f(1,0),vec2f(1,1))[i];
 let local=(u*f.viewport.xy-f.rect.xy)/f.rect.zw;
 return V(vec4f(u*vec2f(2,-2)+vec2f(-1,1),0,1),(local-.5)*r.form.yz);
}
fn box(p:vec2f,h:vec2f,rad:f32)->f32{
 let q=abs(p)-h+rad;return length(max(q,vec2f(0)))+min(max(q.x,q.y),0.0)-rad;
}
fn rot(p:vec2f,a:f32)->vec2f{return vec2f(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);}
fn unit(v:vec2f)->vec2f{return v/max(length(v),.0001);}
fn edgeDir(p:vec2f,h:vec2f,rad:f32)->vec2f{
 let q=abs(p)-h+rad;
 return sign(p)*select(select(vec2f(0,1),vec2f(1,0),q.x>q.y),unit(max(q,vec2f(0))),max(q.x,q.y)>0.0);
}
${e.engraving??""}
// Ceramic outer lips: a vertical wall meeting a flat face through a quarter-circle.
fn lipRadius(id:u32)->f32{return select(1.61,r.shape.y,id==3u);}
fn sectionAt(id:u32, inward:f32)->vec2f{
 if(id>=2u){
   let rad=lipRadius(id);let c=clamp(1.0-inward/rad,0.0,1.0);
   return vec2f(rad*(1.0-sqrt(1.0-c*c)),asin(c));
 }
 let coord=clamp(inward*8.0,0.0,63.999);
 let i=u32(r.cut.z)+2u*u32(coord);
 let low=vec2f(bitcast<f32>(stamp[i]),bitcast<f32>(stamp[i+1u]));
 let high=vec2f(bitcast<f32>(stamp[i+2u]),bitcast<f32>(stamp[i+3u]));
 return mix(low,high,fract(coord));
}
// The inverse section gives the inset of the horizontal contour at this depth.
fn insetAt(id:u32,depth:f32)->f32{
 if(id>=2u){let rad=lipRadius(id);let t=clamp(1.0-depth/rad,0.0,1.0);return rad*(1.0-sqrt(1.0-t*t));}
 let t=min(255.999,256.0*sqrt(clamp(depth/sectionAt(id,0.0).x,0.0,1.0)));
 let i=u32(r.cut.z)+130u+u32(t);
 return mix(bitcast<f32>(stamp[i]),bitcast<f32>(stamp[i+1u]),fract(t));
}
${e.hull??""}
// Soft visibility for a finite light. The projected silhouette is evaluated on the receiver.
fn occult(distance:f32,penumbra:f32)->f32{return 1.0-smoothstep(-penumbra,penumbra,distance);}
${e.keyShade??""}
@fragment fn finish(v:V)->@location(0) vec4f{
 let k=r.form.x;let h=r.form.yz*.5;var p=v.p;let a=r.pose.z;
 let world=r.pose.xy+rot(p,a);let lamp=vec3f(f.viewport.zw,455);
 let ray=(lamp.xy-world)/lamp.z;
${e.ground??""}
 var d=box(p,h,r.form.w);let aa=max(fwidth(d),.22);
 var outline=d;
 let shaped=k==10.0;let id=select(2u,u32(r.shape.x),shaped);
 let sampled=shaped || k==1.0;let travel=select(0.0,f.geo.x,shaped);
 let eye=rot(vec2f(-.139173,.990268)*tan(r.pose.w),-a);
 var skirt=false;
 if(sampled && r.pose.w>0.0 && d> -8.2 && d<13.5){
    let height=select(15.4,r.shape.z-travel,shaped);
    var last=0.0;var hit=false;
    outline=100.0;
    for(var j=0;j<=12;j++){
      let t=f32(j)/12.0;let dep=t*t*height;
      let sd=box(v.p-eye*dep,h,r.form.w)+insetAt(id,dep);
      outline=min(outline,sd);
      if(!hit && sd<=0.0){
        var low=last;var high=dep;
        for(var b=0;b<5;b++){let mid=(low+high)*.5;if(box(v.p-eye*mid,h,r.form.w)+insetAt(id,mid)>0.0){low=mid;}else{high=mid;}}
        p=v.p-eye*high;skirt=high>sectionAt(id,0.0).x;hit=true;
      }
      if(hit && outline < -aa){break;}
      last=dep;
    }
    d=box(p,h,r.form.w);
 }
 var cover=clamp(.5-outline/aa,0.0,1.0);
 let z=select(select(39.0,56.0,k==1.0 || (shaped && r.cut.w>0.0)),25.4,k==7.0);
 let L=normalize(vec3f(rot(lamp.xy-world,-a),lamp.z-z));
 let Vdir=vec3f(rot(vec2f(0,sin(r.pose.w)),-a),cos(r.pose.w));
 let H=normalize(L+Vdir);
 var grain=fract(sin(dot(floor(p*2.3),vec2f(12.9898,78.233)))*43758.54)-.5;
 if(r.textureMode.x>0.5){
   let pixel=vec2u(v.pos.xy);
   var seed=(pixel.x*1597334677u) ^ (pixel.y*3812015801u);
   seed=(seed^(seed>>16u))*2246822519u;
   grain=f32((seed^(seed>>13u))>>8u)/16777216.0-.5;
 }
 let bevel=select(select(1.5,4.8,k==1.0),3.5,shaped);
 let roll=1.0-smoothstep(0.0,bevel,-d);
 var slope=edgeDir(p,h,r.form.w)*roll*1.8;
 if(sampled){
   let angle=select(.5*(sectionAt(id,max(0.0,-d-aa*.25)).y+sectionAt(id,max(0.0,-d+aa*.25)).y),1.55,skirt);
   slope=edgeDir(p,h,r.form.w)*tan(angle);
 }
 var tint=vec3f(.656,.654,.651);var gloss=.19;var rough=.39;var occlusion=1.0;
 if(shaped){
  tint=r.color.xyz+grain*r.optics.x;gloss=r.color.w;rough=r.optics.y+grain*r.optics.z;
  tint+=.045*r.optics.w*clamp((200.0-world.y)/400.0,0.0,1.0);
 }
${e.housings??""}
${e.wheel??""}
 if(shaped){
${e.capShade??""}
  let opening=r.cut.x;let barrel=r.cut.y;
  if(opening>0.0){
   let n=p-vec2f(0,clamp(p.y,-barrel,barrel));let dist=length(n);
   let inside=1.0-smoothstep(opening-.55,opening+.55,dist);
   let t=clamp(dist/(opening+.55)*128.0,0.0,127.9999);
   let i=u32(r.cut.z)+select(0u,387u,r.shape.x<2.0)+u32(t);
   slope-=inside*unit(n)*mix(bitcast<f32>(stamp[i]),bitcast<f32>(stamp[i+1u]),fract(t));
   tint-=inside*.004;
  }
 }
${e.hardware??""}
 let N=normalize(vec3f(slope,1));
 let nl=max(0.0,dot(N,L));
 // Elongated softbox reflected in the normal; rougher finishes broaden its two axes.
 let error=rot(H.xy/max(.16,H.z)-N.xy/max(.16,N.z),a);
 let spread=vec2f(rough+.24,rough);let spec=exp(-.95*dot(error/spread,error/spread));
 // A broad overhead fill wraps around the satin shoulders; the glaze retains a narrower strip.
 var c=tint*(.91+.18*nl)+gloss*spec;
 let sky=clamp((255.0-world.y)/500.0,0.0,1.0);
 if(shaped){
   let reflectedSky=r.optics.w;
   c+=.019*(1.0-min(1.0,reflectedSky))*sky*max(N.z,0.0);
   c-=reflectedSky*(.059*(1.0-sky)+.020*clamp((world.x+150.0)/640.0,0.0,1.0));
 }
${e.reflections??""}
 // A broad fill on the operable face; keep the key wells and cast shadows untouched.
 let softFill=normalize(vec3f(rot(vec2f(-.30,-.42),-a),1.0));
 c+=f.extra.y*tint*.067*max(0.0,dot(N,softFill));
 let shadow=select(0.0,.33*occult(box(p+ray*4.4,h,r.form.w),2.7),k==8.0);
 return vec4f(clamp(c*occlusion,vec3f(0),vec3f(1))*cover,cover+(1.0-cover)*shadow);
}`,De={},te=new WeakMap,We={create({form:e,centre:r=[0,0],angle:i=0,pitch:a=0,scene:t=De,shape:n,stock:o,grain:h=o?.[4]??0,pixelGrain:c=!1,mount:s=0,keyShadow:p=!1}){te.has(t)||te.set(t,Be(t));const u=s===2?t.stampBytes:void 0,y=Ke([...e,...r,i,a,n?.edge.length?0:3,n?.lip??1,n?.size[2]??0,s,n?.opening??0,n?.barrel??0,(u?.length??0)/4,Number(p),...o??[0,0,0,0,0,0,0,0],Number(c),0,0,0]);function v(q){if(!Number.isFinite(q)||q<0||q>1)throw Error("Invalid grain intensity");y.set(20,q)}return v(h),{parameters:y,shader:te.get(t),data:n?Te(n,u):Re,passes:["finish"],measurePadding(q,Z){const X=e[0]===6?Math.ceil(q*.12):e[0]===8?Math.ceil(q*.32):a&&(n||e[0]===1)?Math.ceil(14*q/e[1])+2:0;return{x:X,y:X}},update({angle:q=0,grain:Z=o?.[4]??0,position:X,samples:x}){if(v(Z),y.set(6,q),X!==void 0&&y.set(25,X),x)return this.data={bytes:new Uint8Array(x.buffer,x.byteOffset,x.byteLength)},"draw"},bind(q){if(t.bind)return t.bind(q,{form:e,centre:r,pitch:a,mount:s,parameters:y});const Z=q.inputs.pointer.subscribe(q.requestDraw);let X;return{dispose:Z,measure(){X=q.element.getBoundingClientRect()},frame(){const x=q.inputs.pointer.getSnapshot();if(!X||!x.position||!x.inside||!x.visible||!x.focused)return[-230,-350,0];const z=e[1]/Math.max(1,X.width);return[r[0]+(x.position.x-X.left-X.width/2)*z,r[1]+(x.position.y-X.top-X.height/2)*z,0]}}}}}};function ge({color:e,gloss:r,roughness:i,grain:a=0,pixelGrain:t=!1,roughnessVariation:n=0,skyResponse:o=0}){if(e.length!==3||![...e,r,i,a,n,o].every(c=>Number.isFinite(c)&&c>=0&&c<=1)||i<=n/2)throw Error("Invalid finish coefficients");const h=[...e,r,a,i,n,o];return c=>({create(s={}){return We.create({...s,shape:c,form:[10,...c.size.slice(0,2),c.corner],stock:h,pixelGrain:t})}})}const xe=.033,Ze=ge({color:[.656,.654,.651],gloss:.19,roughness:.39,grain:xe,pixelGrain:!0,skyResponse:1}),Ee=ge({color:[.806,.801,.796],gloss:.073,roughness:.232,grain:.003,roughnessVariation:.024});function Ae(e){const r=document.querySelector(".grain-control"),i=document.createElement("label"),a=document.createElement("input"),t=document.createElement("output");a.type="range",a.id="aluminum-grain",a.min="0",a.max="0.10",a.step="0.001",a.value=String(xe),i.htmlFor=a.id,i.textContent="Aluminum grain",t.htmlFor.add(a.id),t.value=a.valueAsNumber.toFixed(3),a.oninput=()=>{t.value=a.valueAsNumber.toFixed(3),e(a.valueAsNumber)},r.replaceChildren(i,a,t)}const Qe=`
fn ceramicGlossyNormals(grad:vec2f,edge:f32)->mat2x3f {
 let tiltFresnel=0.94*pow(edge,1.15);let tiltSpec=0.985*pow(edge,2.25);
 let normalFresnel=normalize(vec3f(grad*tiltFresnel,sqrt(max(0.0001,1-tiltFresnel*tiltFresnel))));
 let normalSpec=normalize(vec3f(grad*tiltSpec,sqrt(max(0.0001,1-tiltSpec*tiltSpec))));
 return mat2x3f(normalFresnel,normalSpec);
}
`,$e=`
fn darkReflection(material:CeramicOptics,grad:vec2f,edge:f32,rimMask:f32,halfVec:vec3f,toLight:vec2f,normalFresnel:vec3f,normalSpec:vec3f)->vec4f {
  let viewDir=vec3f(0,0,1);
  let edgeCurve=pow(edge,1.15);let specCurve=pow(edge,2.25);
  let nh=max(dot(normalSpec,halfVec),0);let spec=pow(nh,mix(82.0,210.0,edgeCurve)*material.reflection.z);
  let fresnel=pow(1-max(dot(normalFresnel,viewDir),0),2.1);
  let lightLen=max(length(toLight),0.0001);let toLightDir=toLight/lightLen;
  let facing=pow(max(dot(grad,toLightDir),0),0.75);
  let attenuation=1/(1+lightLen*0.0035);
  let specAttenuation=1/(1+lightLen*0.009+lightLen*lightLen*0.00002);
  let borderBand=0.2+0.8*edgeCurve;
  let response=spec*specAttenuation*(0.35+0.65*facing)*(0.15+0.85*specCurve)*4.2*material.reflection.y+fresnel*(0.15+0.85*facing)*1.6*material.gradient.w;
  let intensity=clamp(response*borderBand*attenuation*2.6 + 0.004*pow(edge,6.0f)*material.gradient.w,0,1);
  // Coverage is not radiance. Apply it after saturation so a tiny exposed band
  // cannot become fully opaque merely because the specular response is bright.
  return vec4f(vec3f(intensity),intensity)*rimMask;
}
`,_e="///////////////////////////////++vfz8Ozp5uPg3tvZ1tTS0M7MysnIxsXExMPCwsLBwcLCwsPExMXHyMnLzM7Q0tTX2dze4eTn6u3w9Pf7/v///////////////Pj07+vn4+Dd2dbT0M7MysjGxcPDwsHCwsLCw8TGx8nLzc/S1djb3uLl6e3x9vr/////////////////////////////////////+/by7urm4t/b2NXS0M3LycfGxMPDwsHBwcLDw8TGyMnLzdDT1djc3+Pm6u7z9/fz8O3p5uPg3dvY1tPRz83MysjHxsXEw8LCwsHBwsLCw8TExcbIycvNztDS1dfZ3N/i5ejr7/L1+f3/////////////////////////////////////////////////////////+/fz8O3p5uLf3NnX1NLPzcvJx8XDwsC/vr28u7u6urq6urq7u7y9vr/AwsPFx8nLzc/S1Nfa3eDj5unt8fT4/P////////////v28u3p5eHd2dbTz8zJx8TCwb+9vLu7urq6uru8vb7AwcTGyMvO0dTX29/j5+vw9Pn+//////////////////////////////////r18ezo5ODc2NXRzszJxsTCwL69vLu6urq6uru8vb/AwsTGyczP0tXZ3ODk6O3x8O3p5uLf3NnW1NHPzMrIxsTCwcC+vby8u7q6urq6uru7vL2+v8DCw8XHycvO0NLV2Nve4eTo6+/y9vr+/////////////////////////////////////////////////////fn18e3p5uLf3NnW09DNy8jGw8HAvry6ubi2tbW0s7OzsrKzs7O0tba2uLm6vL7AwsTGyMvN0NPW2dzf4+bq7fH1+f3////////69fDs5+Pf2tbTz8zIxcLAvbu5uLa1tLOys7Ozs7S2t7i6vL/BxMfKzdHV2dzh5eru8/j9//////////////////////////////759O/r5uHd2dXRzsvHxcK/vbu5t7a0tLOysrKztLW2t7m7vb/CxcjLztLW2d7i5uvq5uLf3NjV0tDNysfFw8G/vbu6uLe2tbSzs7OysrOzs7S1tba4ubq8vsDCxMbJy87R1Nfa3uHk6Ozw9Pj8//////////////////////////////////////////////////r28u7q5uPf3NjV0s/MycbDwb68uri2tLOysK+uraysq6urq6urrK2trq+wsrO1t7i6vL/BxMbJzM/S1dnc4OPn6+/z9/v/////+fTw6+bh3djU0MzIxcK+u7m2tLKwr62srKurq6ysra6vsbO1t7q9wMPHys7S1tvf5Ojt8/j9///////////////////////////9+PPu6eXg29fTz8vHxMG+u7i1s7Gwrq2sq6urq6usra6wsrO2uLu+wcTIy8/T2Nzg5ePg3NjV0s7LycbDwL68ube2tLKxsK6uraysq6urq6usrK2ur7Cys7W3ubu9v8LFx8rN0NTX2t7i5unt8fb6/v////////////////////////////////////////////359PDs6OTg3NnV0s7LyMXCv7y6t7Wzsa+trKqpp6empaSkpKOjpKSkpaanqKmqrK2vsbO1uLq9v8LFyMvP0tbZ3eHl6e3x9fn+//r07+rl4NvX0s7KxsK+u7i0sq+tq6mnpqWko6SkpKSmp6iqrK6ws7a5vcDEyMzQ1dne4+jt8vf8/////////////////////////fjz7ujk39rW0c3JxcG9ure0sa6sqqinpqWko6OjpKWmp6mqrK+xtLe6vsHFyc3S1trf3dnV0s7LyMTCv7y5t7WysK6tq6mop6alpKSko6OkpKSlpqeoqaqsrq+xtLa4u77Aw8bKzdDU19vf4+fr8PT4/f/////////////////////////////////////////89/Pu6ubi3trW0s7LyMTBvru4tbOwrqyqqKako6Ggn56dnZycnJycnJ2enp+goqOkpqiqrK6xs7a4u77BxMjLz9PW2t7i5urv8/j69e/q5N/a1dHMyMS/u7i0sa6rqKajoqCenZ2cnJydnZ6foaOlp6mtsLO2ur7BxsrP09jd4uft8vf9//////////////////////748+3o497Z1NDLxsK+urezsK2qp6WjoZ+enZ2cnJydnZ6goaOlp6qtsLO3u77Dx8vQ1dnW08/LyMTBvru4tbKwraupp6WkoqGfn56dnZycnJycnZ6en6Cio6SmqKqsr7G0t7m8wMPGys3R1dnd4eXp7vL3/P//////////////////////////////////////+vbx7ejk39vX08/LyMTBvbq3tLGurKmnpKOhn52bmpmYl5aVlZWUlJWVlZaXmJmanJ2foaOlp6qsr7G0t7u+wcXIzNDU2Nzg5Ont8vXv6uTf2tXQy8bCvbm1sa6qp6Shn5yamZeWlZWVlZWVl5iZm56go6aprK+zt7vAxMnO09jd4uft8/j+////////////////////+fTu6OPe2NPPysXAvLi0sKyppqOgnpyamJeWlZSUlJWWl5ianJ6go6aprbG0uL3BxcrP1NDMyMXBvrq3tLGuq6mmpKKgnpybmZiXlpaVlZSUlZWVlpeYmZqcnZ+ho6Woqq2wsra5vMDDx8vO0tbb3+Po7PH2+v///////////////////////////////////vr18Ovn4t7Z1dHNycXBvrq3s7CtqqeloqCdm5mXlZSTkZCPj46NjY2NjY2Oj4+QkpOUlpiam56go6Woq66xtLe7vsLFys7S1tre4+fs8Orl39rUz8rFwLy3s6+rp6SgnZqXlZORkI+OjY2Njo6PkZKUlpmcn6Klqa2xtbq+w8jN0tfd4uju9Pn///////////////////r07+nj3tjTzsnEv7u2sq6qpqKfnJmXlZKRj46OjY2Njo6PkZOVl5mcn6Omqq6ytru/xMnOysbCvrq3tLCtqqekop+dm5mXlZOSkZCPjo6NjY2NjY6Pj5CRk5SWmJqcnqCjpqmsr7K1ubzAxMjM0NXZ3eLm6/D1+v////////////////////////////////759O/q5eHc2NPPy8fDv7u3tLCtqaajoJ6bmZaUkpCOjYuKiYiHhoaGhYWGhoaHiImKjI2OkJKUl5mbnqGkp6qtsbS4u7/Dx8vP1Njd4ebr5eDa1c/KxcC7trGtqaSgnZqWk5COjIqIh4aGhoaGh4iJi42PkpWYm5+jpquvtLm+w8jN0tjd4+nv9fv////////////////89vDq5N7Z087Iw765tbCrp6OfnJiVkpCNi4mIh4aFhYWGh4iKi42Qk5WZnKCjqKywtbq/xMjDv7u4tLCtqaajoJ2bmJaTkY+OjIuJiIeHhoaFhYaGhoeIiYqLjY+RkpWXmZyfoqWoq6+ytrq+wsbKztPX3OHl6u/0+f7////////////////////////////9+PPu6eTg29bSzcnEwLy4tLCtqaajn5yZl5SSj42LiYeFhIOBgIB/fn5+fn5+f4CBgYOEhYeJi42PkpSXmp2go6aqrbG1ub3BxcnO0tfb4OXh29XQysW/urWwq6einpqWk4+MiYeEg4GAf35+fn9/gYKEhoiLjpGUmJygpamus7i9wsfN09ne5Orw9vz//////////////ffx6+Xf2dTOycO+ubSvqqahnZmVko6LiYaEgoF/f35+fn+AgYKEhomMj5KWmZ2ipqqvtLm+wb25tbGtqqajn5yZlpSRj4yKiIaFg4KBgH9/fn5+fn5/gICBg4SGh4mLjpCSlZibnqGlqKyws7e7wMTIzdHW29/k6e/0+f7//////////////////////////fjz7ejk39rV0MzHw766trKuqqajn5yZlpOQjYqIhoSCgH59e3p5eHd3d3Z2d3d4eHl6e31+gIKEhoiLjZCTlpmcoKOnqq6yt7u/w8jM0dba39zW0MvFwLq1r6qloZyYlJCMiYWCgH17enh3d3d3d3h5enx/gYSHio6Slpqfo6itsri9w8jO1Nrg5uzy+P/////////////58+3n4dvVz8nEvrizrqmkoJuXk4+LiISCf317eXh3dnZ2d3h5e31/goWIi4+Tl5ugpamutLm7t7Ovq6ejn5yZlZKPjYqHhYOBf318e3l5eHd3dnZ3d3d4eXp7fX6AgoSGiYuOkZSXm56hpamtsbW5vsLHy9DV2t/k6e7z+f7///////////////////////348+3o497Z1M/KxsG9uLSwrKikoJyZlZKPjImGg4F+fHp4d3V0cnJxcG9vb29vb3BxcnN0dXd5e3x/gYSGiYyPkpaZnaCkqKywtLm9wsbL0NXa2NLMxsC6ta+qpaCblpKOiYWCf3t5dnRycXBvb29wcXJzdXd6fYCEiIuQlJmeo6itsri+xMnP1dvh6O70+////////////PXv6eLc1tDKxL+5s66po56alZCMiISBfnt4dnRycXBvb29wcXJ0dnh7foGFiI2RlZqfpKmutLWxraikoJ2ZlZKPi4mGg4B+fHp4dnRzcnFwcG9vb29vcHFyc3R1d3l7fX+ChIeKjZGUl5ufo6err7O4vMHGys/U2d7k6e70+f/////////////////////++PPt6OPe2NPOysXAu7eyrqmloZ2ZlpKPi4iFgn98end1c3FvbmxramloaGhnZ2hoaWlqa21ucHFzdXh6fX+ChYiLj5OWmp6ipqqus7e8wMXKz9TTzcfBu7WwqqWfmpWQjIeDf3t4dXJvbWtqaGhoaGhpamxucHN2eX2BhYqOk5idoqits7m/xcrR193k6vH3/f/////////48evl3tjSzMbAurSuqaOemZSPi4aCfnp3dHFubGppaGhnaGhpa2xvcXR3e36Ch4uPlJmepKmvr6umop6alpKPi4iFgn98eXd1cnFvbWxqamloaGdnaGhpaWprbW5wcnN2eHt+gIOHio2RlZicoKWprbK2u8DFys/U2d7k6e/0+v///////////////////vnz7ejj3djTzsnEv7q1sayoo5+bl5OPi4iEgX57eHVzcG5samhmZWRjYmFgYGBgYGBhYmNkZWdoamxucXN2eHt+gYWIjI+Tl5ugpKitsba7wMTJzs/Jw723sauloJqVkIuGgX15dXFua2hmZGJhYGBgYWJjZWdqbXBzd3t/hImOk5ido6mutLrAxs3T2eDm7fP6////////+/Tu5+Ha1M7Hwbu1r6mknpmTjomFgHx4dHBtamdlY2JhYGBgYWJjZWdqbXB0eHyAhYqPlJmfpKqppaCcmJSQjIiFgX57eHVycG1raWdmZGNiYWFgYGBgYGFiY2RlZ2hqbG9xdHd5fYCDhoqOkpaanqOnrLG1ur/Eyc7U2d/k6e/1+v/////////////////69O7p493Y087Iw765tLCrpqKdmZWRjYmFgX56d3RxbmxpZ2VjYV9eXFtaWllZWFhZWVpaW11eX2FjZWdqbG9xdHh7foKFiY2RlZmeoqersLW6v8TJzMW/uLKspqCblZCKhYB7d3Nua2dkYV9dW1pZWVlZWlxeYGNmaW1wdXl+g4iNkpiepKqwtrzCyc/W3OLp8Pf9//////748erk3dbQysO9t7GrpZ+ZlI6JhH96dnFtaWZjYF5cWllZWFlZW1xeYGNmam5ydnp/hImPlJqfpaOfmpaSjYmFgn56d3RxbmtpZmRiYF5dXFtaWVlYWFlZWlpbXV5fYWNlaGptcHJ2eXyAhIiLkJSYnaGmq6+1ur/Eyc7U2d/k6vD2+///////////////+vXv6eTe2NPOyMO+uLSvqqWgnJeTjoqGgn57d3RwbWpnZWJgXVxaWFZVVFNSUVFRUVFRUlNUVVdYWlxeYGJlaGtucXR4e3+Dh4uPk5icoaaqr7S5vsTIwbu0rqiinJaQi4WAenVxbGhkYF1aV1VUUlFRUVJTVFZZXF9iZmpvc3h+g4iOlJmfpauyuL7Fy9LY3+bt8/r/////+/Tu5+Da08zGv7mzrKagmpSPiYN+eXRwa2djX1xZV1VTUlFRUVJTVVdZXGBjZ2xwdXl/hImPlZuhnZmUkIuHg397d3RwbWpnZGFfXVtZV1ZUU1JSUVFRUVFSU1RVVlhaXF5gY2ZpbG9ydnp9gYWKjpKXm6Clqq+0ub7Eyc/U2uDl6/H3/f////////////z28Ork39nTzsjDvrizrqmkn5qWkY2IhIB8eHRxbWpmY2BeW1lWVFJQUVJUVVVWVldXVlZVVFRSUVFTVFZZW15hZGdqbXF1eHyAhImNkpaboKWqr7S5vsS9t7GqpJ2XkYuFgHp1cGtmYl5aVlNQUlRVVldWVlVTUVJVWFxgZGluc3h9g4mPlZuhp660u8HHztXc4+nw9/7////48erk3dbQycK7ta+oopyWkIqEfnl0bmplYV1ZVVJQU1RWVldWVlRSUFNVWV1hZWpvdHl/hIqQlpyYk46KhYF9eXVxbWpmY2BdWlhWU1JQUlNUVVZWV1dWVlVVVFJRUVNVV1lcX2JlaGxvc3d7f4OIjJGWmp+kqa+0ub/Eys/V2+Hm7PL4/v/////////99/Hr5eDa1M7Jw764s66po56alZCLh4J+enZybmpmY19cWVZUUVFTVVdYWltcXV5eXl5eXl1cW1pYV1VTUVJUV1pdYGNnam5ydnp+g4eMkJWan6SprrS5vrqzraagmZONh4F7dXBqZWBcV1NQVFdZW11eXl5dXFpYVVJSVVpeY2htc3l+hIqQl52jqrC3vcTL0tng5u30+////PXu5+Ha08zFv7ixq6SemJGLhX95dG5pZF9bVlJRVVhaXF1eXl5dXFpXVVFTV1tfZGlvdHqAhoySl5KNiIR/e3ZybmpnY2BcWVZUUVFUVlhZWlxdXV5eXl5eXVxbWlhWVVJQUlVYW15iZWltcHV5fYKGi5CVmp+kqa+0ur/FytDW3OLo7vT6//////////nz7efh29XPysS+ubOuqKOemZSPioWBfHhzb2tnY2BcWVZTUFNWWFpcXmBhY2NkZWVmZmVlZGNiYWBeXFpYVVNQU1ZZXWBkaGxwdHh9gYaLkJSZn6SprrS5trCpopyVj4mCfHZwa2VgW1ZRU1daXmBiZGVmZWVjYl9cWVVRVFleY2hudHqAhoyTmaCmrbS6wcjP1tzj6vH4///58uzl3tfQycK7ta6noZqUjYeBe3VvaWReWVVQVFhbX2FjZWVmZWRjYV5bWFRQVVpfZGpvdXuBiI6RjIeCfnl1cGxoZGBcWVZSUVRWWVtdX2FiY2RlZWZmZWVkZGJhYF5cWldVUlFUWFtfYmZqb3N3fIGFio+UmZ+kqa+0usDGy9HX3ePp8Pb8///////69O7o4tzW0MrFv7m0rqijnpmTjomEgHt2cm1pZWFdWVZSUVRXWl1fYmRlZ2lqa2xtbW1tbW1sa2poZ2VjYV9cWldUUVNWWl1hZWlucnd7gIWKj5SZn6Spr7SzrKafmJKLhX54cmxmYFtVUFVZXmFlZ2psbW1tbGtpZmNfW1dSU1heZGlvdXyCiI+VnKOqsLe+xczS2eDn7/b9/vfw6eLb1M3Gv7ixq6Sdl5CJg312cGpkX1lUUVZaX2JmaGpsbW1tbGpoZWJeWlZRVFpfZWtxd32EioyHgn14c29qZmJeWlZSUVRYWl1gYmRmaGlra2xtbW1tbWxramhnZWNhXlxZVlNRVFhcYGRobXF2e4CFio+UmZ+kqq+1u8HHzdPZ3+Xr8fj+/////fbw6uTe2NLMxsC6tK+po56Zk46JhH96dXBsZ2NeW1dTUVVYW15hZGZpa21vcHFyc3R0dXV0dHNycXBubGtoZmRhXltYVFFTV1tfY2hscXZ6f4SJj5SZnqSqr7CpopyVjoeBenRuZ2FbVlBVW19kaGtvcXN0dXR0cnBtamVhXVhSU1lfZWtxeH6Ei5KZoKattLvCydDX3uXs8/r79O3m39jRysO8ta6noZqTjIZ/eXJsZmBaVFJXXGFlaWxvcnN0dXRzcW9saGVgW1ZRVFpgZm1zeYCGhoF8d3JtaWRgW1dTUVRYW19hZGdpbG1vcXJzdHR1dXR0c3JxcG5samhlY2BdWVZSUlVaXmJna3B1en+EiY+Ump+lq7G2vMLIztTb4eft9Pr////58uzm39nTzcfBu7WwqqSemZOOiYN+eXRvamZhXVhUUFRYW19iZWhrbXBydHZ3eXp7fHx8fHx7e3p5d3Z0cnBta2hlYl5bV1NRVVldYmZrcHV6f4SJj5SZn6WqraafmJKLhH13cGpjXVdRVVtgZWpucnV4ent8fHt5dnRwbGdiXVhSVFphZ210eoGIj5aco6qxuL/GzdTb4unw9/ny6uPc1c7HwLmyrKWel5CJgnx1bmhiW1VRV1xhZmtvc3Z5e3x8fHt4dnNva2ZhXFZQVlxiaW92fIOBfHdybWhjXlpVUVNXW19iZWhrbnBzdXZ4eXp7fHx8fHt7enl3dXRxb2xqZ2NgXFlVUVNYXGFmam90en+Eio+VmqCmrLK4vsTK0Nbd4+nw9v3/+/Xu6OHb1c/Jw723sauln5qUjomDfnlzbmplYFtXUlJWWl5iZWlsb3J0d3l7fX+AgYKDg4SEg4OCgYB/fXt5d3Ryb2xoZWFeWlZSU1dcYGVqb3R5f4SJj5WaoKaqo52Wj4iBenNtZl9ZU1RaYGVrcHR5fH+Bg4SDgoB9enZybWhiXFZQVl1janB3foWMk5mgp662vcTL0tng5+719u/o4drTzMW+t7CpopuUjYZ/eHJrZF5XUVVbYWdscXZ6fYCCg4SDgoB9eXVxbGZhW1VRWF5lbHJ5gHx3cWxnYl1YVFFVWV5hZWlsb3J1d3p8fn+BgoODhISDg4KBgH99e3h2c3FtamdjX1tXU1JWW2Blam90en+FipCWm6GnrbO5wMbM0tnf5ezy+f738erk3tfRysS+uLKspqCalY+JhH55c25pZF9aVVFUWF1hZWhsb3N2eXx+gYKEhoeJioqLi4uLiomJh4aEgoB+e3h1cm9saGRgXFhTUVZbYGRqb3R5f4SKkJWboaehmpOMhX53cGljXFVRWF5kanB1en+DhomKi4uKh4SAfHdybWdhWlRSWWBnbXR7gomQl56lrLO6wcjP1t3k6/Lz7OXe19DJwru0raafmJGKg3x1bmhhWlNTWmBmbHF3fICEh4mLi4uJh4OAe3Zxa2VfWVNUW2Job3Z6d3FsZ2FcV1JSV1tgZGhsb3N2eXx/gYOFh4iJiouLi4uKiomHhoSCgH16d3RxbWlmYV1ZVFFVWl9kam90en+Fi5GXnaOpr7W7wsjO1dvi6O/1+vPt5uDa083GwLq0rqiinJaQioR/eXNuaWReWVRRVVpeY2drb3N2en2Ag4WIioyNj5CRkpKTk5KSkZCPjYuJh4WCf3x5dnJuamZiXllVUFVaX2Rpb3R6f4WLkJacop6XkImCe3RtZl9ZUlVcYmhvdXqAhYmNkJKTkpGOi4eCfXdxa2VfWFFWXWNqcXh/ho2Um6KpsLe+xc3U2+Lp8PHq49zVzsfAubGqo5yVjoeAeXJrZV5XUFZdZGpwdnyBhoqOkJKTkpCNioaBe3ZwamNdVlFYXmVrcHJxbGdhXFdSU1hdYWZqbnJ2eX2Ag4aIioyOj5GSkpOTkpKRkI+Ni4mHhIF+e3d0cGxoY19aVVBVWl9kam91e4GGjJKYnqWrsbe+xMrR197l6/L28Onj3NbPycK8tq+po52XkYuFgHp0bmljXllUUVZbYGRpbXF1eX2AhIeKjI+Rk5WWmJmZmpqampmYl5aVk5GOjImGg4B8eXVxbWhkX1tWUVRaX2Rpb3V6gIaMkpienJWOh394cWpjXVZRWF9mbHN5f4WKj5OXmZqamJWRjYeCfHVvaWJbVFNZYGdudXyEi5KZoKeutbzDytHY3+bt7ufg2dLLxL22r6ihmpOMhX53cGliW1RTWmFnbnV7gYeMkZSYmpqZl5SQi4aAenRuZ2BZUlRbYGZpa2pmYlxXUVRZXmNnbHB0eXyAg4eKjY+SlJWXmJmampqamZmXlpSSkI6LiIWCfnp2cm5pZWBbVlFUWl9lanB2fIKIjpSaoKets7rAx83U2uHo7vPs5t/Y0svFvriyq6WfmZONh4F7dW9qZF5ZVFJXXGFmam9zeHyAg4eKjZCTlpianJ6foKGhoqKhoaCfnZyamJWTkI2KhoN/e3dzbmplYFtWUVRaX2VqcHZ7gYeNlJqZkouEfXZvaGFaU1RbYmlwdn2EipCVmp6goqGfnJeSjIaAenNsZV5XUFdeZWxzeoGIj5adpKuyucDHztXc5Ovs5d7X0MjBurOspZ6XkImCe3RtZl9YUVZdZGtxeH+Fi5GWm5+hoqGem5aRi4V+eHFqY1xVUFZbX2JjYmBcV1JUWV5jaG1ydnt/g4eKjpGUlpmbnZ6goKGioqGhoJ+dnJqXlZKPjIiEgXx4dG9rZmFbVlFVWmBma3F3fYOKkJaco6mvtrzDytDX3uTr7+ni3NXOyMG7tK6noZuUjoiCfHZwamVfWVRSV1xiZmtwdXl+goaKjZGUl5qdn6GjpaanqKmpqamop6alo6GfnZqXlJGNiYWBfXl0cGtmYVxWUVRaYGVrcXd9g4mPlZePiIF6c2xlXldQV15lbHN6gIeOlJqgpKepqKainZeQioN9dm9oYVpTVFtiaXB3foWMk5uiqbC3vsXM09rh6Oni29TNxr+4saqjnJWOh394cWpjXFVSWWBnbnV7gomQlpyhpaipqKWhm5WPiIJ7dGxlXldPUFVYW1xbWVZRVFlfZGluc3h8gYWJjZGUmJudoKKkpqeoqampqainpqWjoZ6cmZaSj4uHg356dXBrZmFbVlFVW2FnbXN5f4WMkpifpayyucDGzdPa4ejs5d/Y0cvEvrewqqOdl5CKhH54cmxmYFpUUVdcYmdscXZ7f4SIjJCUmJueoaSmqausrq+wsLGxsLCvrqyqqKakoZ6bl5SQjIiDf3p1cGxmYVxWUVVbYGZscnl/hYuRlI2Gf3hxamNcVVNaYWhvdn2Ei5GYn6WqrrCwrKehm5SNhn95cmtkXVZSWWBnbnV8g4qRmJ+mrbS7wsnQ197l5+DY0crDvLWup6CZkouEfXZvaGFaU1RbYmlwd36FjJOaoKasr7Gvq6agmZKLhH12bmdgWVFKTlFTVFRST1NZXmRpb3R5foKHi4+Ul5ueoaSnqautrq+wsLGwsK+urKqopqOgnJmVkY2JhIB7dnFrZmFbVVFWXGJobnV7gYiOlJuhqK+1vMPJ0Nfe5eni29XOx8G6s62moJmTjIaAeXNtZ2FbVVFWXGJnbHJ3fIGFio6Tl5ueoqWoq62wsrS1tre4uLi4t7a1tLKwrauopaGempaSjomFgHt2cWxmYVtWUFZcYmhudHqBh42RioN8dW5nYFlSVVxjanF4f4aNlJuiqa+1uLeyrKWel5CJgnx0bWZfWFFWXWRrcnmAh46VnKOrsrnAx87V3OPk3dbPyMG6s6ylnpePiIF6c2xlXldQV15lbHN6gYiPlp2kqrG2uLawqqOclI2Gf3dwaGFZUkpISkxNTExSWF1jaW50eX6DiI2RlpqeoqWoq66wsrS2t7i4uLi3trWzsa+sqqajn5yXk4+KhYB7dnFrZmBaVFJYXmRqcHd9hIqRl56lq7K5v8bN1Nvi5t/Y0svEvbawqaOclY+Ignx1b2ljXVdRVVthZ2xyd3yBhouQlJmdoaWorK+ytbe5u7y+v7/AwL+/vry7ube0sq+rqKSgnJiUj4uGgXx2cWxmYFpVUVddZGpwdn2DiY+IgXpzbGVdVlFYX2ZtdHuCiZCXnqWss7q/vLavqKGak4yFfndwaWJbVFNaYWlwd36FjJOaoaivtr3Ey9LZ4OHa08zFvrewqaKblI2Gf3hxamNcVVJZYGdudn2Ei5KZoKeutLvAu7OspZ2Wjod/eHBpYlpTS0RDRUVKUFZcYmhuc3l+hImOk5ecoKSorK+ytbe6vL2+v7/Av7++vLu4trOwraqmop6ZlZCLhoF7dnBqZV9ZU1NaYGZtc3mAh42Um6Gor7a8w8rR2N/j3NXOyMG6s6ymn5mSi4V+eHFrZV5YUlRaYGZrcXd8gYeMkZaan6Onq6+ztrm8vsDCxMXGx8fHx8bFxMLAvru4tbKvq6ejnpqVkIuGgXx2cGtlX1lTU1lfZmxyeX+FjIV+d3BpYltUU1phaG92foWMk5qhqK+2vcS/ubKrpJ2Wj4iBenNsZV1WUVhfZm10e4KJkJeepayzusLJ0Nfe39jRysO8ta6mn5iRioN8dW5nYFlSVVxjanF4f4aNlJuiqbC4vsO8tK2lnpePiIB5cWpiW1NMRD1BSE5UW2FnbXN4foSJjpOYnaKmq6+ytrm8v8HDxMbHx8fHxsXEwsC9ure0sKyopJ+blpCLhoB7dW9pY11XUVVcYmlvdnyDipCXnqWss7nAx87V3ODZ0svFvrewqaKclY6IgXt0bWdhWlRSWF5kanB2fIGHjJGWm6Clqa6ytrm9wMPFyMnLzc7Oz8/OzczLycfFwr+8ubWxramkoJuWkYuGgXt1cGpkXlhSVVtiaG51e4KJg3x0bWZfWFFWXWRrcnmAh46VnKOqsbi/xsK8ta6mn5iRioN8dW5nYFlSVVxjanF5gIeOlZyjqrG4v8bN1Nvc1c7HwLmyq6Sdlo+IgXpzbGVdVlBXXmZtdHuCiZCXnqWss7rBxLy1raael4+IgHlxamJbU0xEP0VMUllfZWtxd32DiY6UmZ6jqKyxtbm9wMPGyMrMzc7Oz87OzMvJx8TBvrq3s66qpaCblpCLhYB6dG5oYltVUlheZWxyeYCGjZSboqmwtr3Ey9La3dbPyMK7tK2mn5iSi4R+d3BqY11WUFZdY2lvdXuBhoyRl5yhpquvtLi8wMPHyszP0dPU1dbW1tbV1NLQzszJxsO/u7ezr6qloJuWkYuGgHp0bmhiXFZRV15kanF4foWAeXJrZF1WUVhfZm51fIOKkZifpq20u8LJxb63sKmim5SNhn94cWpjXFVTWmFob3Z9hIuSmaCnrrW8w8rR2drTzMW+tq+ooZqTjIV+d3BpYltUU1phaG92fYSLkpmgqK+2vcTEvLWtpp6Xj4iAeXFqYltTTERCSVBWXGNpb3Z8goiNk5meo6musre7v8PHys3P0dPV1dbW1tXU0tDOy8jFwb25tLCrpqCblpCKhH54cmxmX1lSVFtiaG92fIOKkZifpq20u8LJ0Nfb1M3Gv7ixqqOclY6IgXpzbWZgWVJUWmFnbXN5f4WLkZecoaessbW6vsLGys3Q09bY2tvc3d7d3dzb2tjV09DNycbCvrm1sKumoZuWkIqFf3lzbWZgWlNTWmBnbnR7gn12b2hhWlNUW2JpcHd+hYyTmqGosLe+xczIwbqzrKWel4+IgXpzbGVeV1BXXmVsc3qBiJCXnqWss7rByM/W19DJwru0raafmJGKg3x1bWZfWFFWXWRrcnmAh46VnKOqsbi/xsS8ta2mnpePiIB5cWpiW1NMREZMU1pgZ210eoCGjJKYnqOprrO4vcHGys3R1NbZ2tzd3d7d3NvZ19XSz8vHw7+6tbCrpqCalY+Jg312cGljXVZRV15lbHN5gIeOlZyjqrG4v8bN1djRysO8ta6noJmSi4V+d3BpY1xVUVheZWtxeH6EipCWm6GnrLG2u8DEyc3R1Nfa3d/h4+Tl5eXl5OPh393a19TQzMjEv7q2saumoJuVj4mDfXdxamReV1BWXWNqcXh/e3RtZl9YUVZeZWxzeoGIj5adpKuyucDHzsrDvLWup6CZkouEfXZvaGFaU1VcY2pxeH+GjZSboqmwt77FzNPVzsa/uLGqo5yVjoeAeXJrZF1WUVhfZm10e4KJkJifpq20u8LJxLy1raael4+IgHlxamJbU0xESVBXXWRqcXd+hIuRl52jqK6zub7Dx8zQ1Nfb3eDi4+Tl5eXk4+He3NnV0s7JxcC7trCrpZ+Zk42HgXp0bWdgWVNUW2JpcHZ9hIuSmaGor7a9xMvS1s/Iwbqzq6Sdlo+Ignt0bWZfWVJVW2Jpb3V8goiOlJqgpqyxt7zBxsrP09fb3uHk5ujq6+zt7Ozr6ujm5OHe2tfTzsrFwLu2sauloJqUjoiBe3VuaGFbVFNZYGdudHl3cWpjXFVSWWBnbnV8g4qRmKCnrrW8w8rRzca/uLGqo5yVjoeAeXFqY1xVUllgZ251fIOKkZifp661vMPK0dLLxL22r6ihmpOMhH12b2hhWlNUW2JpcHd+hYyTmqGor7a9xMvEvLWtpp6Xj4iAeXFqYltTTEVMU1phZ251e4KIj5Wboaets7m+w8jN0tba3uHk5+nr7Ozt7Ovq6Obj39zY1M/LxcC7tbCqpJ6YkYuEfndxamNdVlFYX2ZtdHuCiZCXnqWss7vCydDUzMW+t7CpopuUjYZ/eHFqY1xVUlhfZmxzeYCGjJOZn6Wrsba8wcbL0NXZ3eHl6Ovu8PHz9PT09PPx7+3r6OTh3dnU0MvGwLu2sKqknpiSjIV/eXJrZV5XUVZdZGpvcXBsZ2BaUlVcY2pxeH+GjZSboqmwt77FzNPQycG6s6ylnpeQiYJ7dG1mX1hRVl5lbHN6gYiPlp2kq7K5wMfOz8jBurOspZ6XkImCe3RtZl9YUVZdZGtyeYCIj5adpKuyucDHy8S8ta2mnpePiIB5cWpiW1NMSE9WXWRrcXh/hYySmZ+mrLK4vcPJztPY3OHl6Ovu8PLz9PT08/Hv7erm4t7a1dDLxcC6tK6oopyVj4iCe3RuZ2BZUlVcY2pxeH+GjZWco6qxucDHztLKw7y1raafmJGKg3x1bmdgWVJVW2JpcHZ9hIqQl52jqa+1u8HGzNHW29/k6Ovv8vX3+fr7/Pv7+vn39PLv6+fj39rV0MvGwLq1r6mjnJaQiYN8dW9oYVtUU1lfZGhqaWZiXFZQV15lbHN6gYiPl56lrLO6wcjP1tLLxL22r6ihmpOMhX53cGliWlNUW2JpcHd+hYyTmqGor7e+xczNxr+4saqjnJSNhn94cWpjXFVSWWBnbnV8g4qRmJ+mrbS7wsrLxLy1raael4+IgHlxamJbU0xLUllgZ250e4KJj5ado6qwtrzCyM7T2N7i5+vv8vX4+fv7/Pv6+Pbz8O3p5ODb1dDKxb+5s6ymoJmSjIV+d3BqY1xVUllgaG92fYSLk5qhqK+3vsXM0MjBurOrpJ2Wj4iBenJrZF1WUVheZWxzeoCHjpSboaeutLrAxsvR1tzh5eru8vb5/P7///////////77+PXy7unl4NvW0MvFv7mzraegmpONhoB5cmtkXldQVVpeYWJiYFxXUlNaYWhvdn2Ei5KZoKeutbzDytHZ1c7HwLmyq6OclY6HgHlya2RdVlFYX2ZudXyDipGYn6attLvCycrDvLWup6CZkouEfXZvaGFaUlRbYmlweH+GjZSboqmwt77FzMvEvLWtpp6Xj4iAeXFqYltTTE1UW2JpcXd+hYyTmqCnrbS6wcfN09je4+jt8fX5/P///////////fr38+/q5eDb1c/Jw723sKqjnJaPiIF6c21lXldQV15lbHR7gomRmJ+mrbW8w8vOxr+4samim5SMhX53cGliW1RTW2Fob3Z9hIuRmJ6lq7K4vsTK0Nbc4ebr8PT4/P///////////////////Pj07+rm4NvV0MrEvrexq6Sel5CKg3x1bmdhWlNPVFdaW1tZVlJOVVxjanF4f4eOlZyjqrG4v8bN1NvX0MnCu7Stpp+YkYqDfHVuZ2BZUlZdZGtyeYCHjpWco6qxuL/GyMG6s6yknZaPiIF6c2xlXltZV15lbHN6gYiPlp2kq7K6wcjPy8S8ta2mnpePiIB5cWpiW1NMUFdeZWxzeoGIj5adpKqxuL7Fy9HX3ePo7vP3/P////////////////359fDr5eDa1M7Hwbu0raegmZKLhH12b2hhWlNVXGNqcnmAh4+WnaSss7rCyczEvbavp6CZkoqDfHVuZl9YUVZdZGtyeYCHjpWboqmvtrzCyc/V2+Hm7PH2+v///////////////////////vr18Ovm4NrUzsjCu7WuqKGalI2Gf3hxamNcVU5NUFNTU1JPS1FYX2ZtdHuCiZCXnqWss7rBydDX3trTzMW+t7CpopuUjIV+d3BpYltUU1phaG92fYWMk5qhqK+2vcTFvrewqaKblI2Gf3hxamJjY2BdYWhvdn2Ei5KZoKeutbzDytHLxLy1raael4+IgHlxamJbU0xSWWBnbnZ9hIuSmaCnrrS7wsjP1dzi6O3z+P3////////////////////69fDq5N7Y0svFvrewqqOclY6HgHlxamNcVVNaYWhwd36FjZSco6qyucDIysO7tK2lnpeQiIF6c2xkXVZRWGBnbnV8g4qRmJ6lrLO5wMbN09nf5evx9vv///////////////////////////v18Orl39nSzMa/ubKrpJ6XkImCe3RtZl9YUElJS0xMSkhMU1phaG93foWMk5qhqK+2vcTL0tng3dXOx8C5squknZaPiIF6c2xlXldRWF9mbXR7gomQl56lrLO6wcK7tK2mn5iRioN8dW5naWtqZ2JjanF4f4aNlJuiqrG4v8bN08vEvLWtpp6Xj4iAeXFqYltTTFRbYmlweH+GjZSboqqxt77FzNPZ4Obs8vj+///////////////////////69e/p4tzVz8jBurOtpp6XkImCe3RsZV5XUVhfZ251fYSLk5qiqbC4v8bJwbqzq6SdlY6Hf3hxamJbVFNbYmlwd36FjJSboaivtr3DytHX3uTq8Pb7//////////////////////////////v17+nj3dbQycO8ta6noZqTjIV9dm9oYVpTS0RERERDSE9WXWRrcnmAh46VnKOqsbnAx87V3OPf2NHKw7y1rqegmZKLhH11bmdgWVJVXGNqcXh/ho2Um6KpsLe9vrixq6Sdlo+IgXpya2pvcnFtZ2ZtdHuCiZCXnqWss7rByM/Ty8S8ta2mnpePiIB5cWpiW1NOVV1ka3J6gYiPl56lrLO6wcjP1t3j6vD3/f/////////////////////////58+3m4NnSy8S9tq+ooZqSi4R9dm5nYFhRVl5lbXR7g4qRmaCnr7a+xcfAubGqo5uUjIV+dm9oYFlSVV1ka3J6gYiPlp2kq7K5wMfO1Nvi6O70+v////////////////////////////////r07efh2tPNxr+4saqjnJWOh4B5cWpjXFRNRj89PUNKUVhfZ251fIOKkZifpq20u8LJ0Nfe5eLb1M3GvrewqaKblI2Gf3hxamNcVVNaYWhvdn2Ei5KZoKats7e4tK6ooZqTjIV+d3BpbnV6eHFqaG92fYSLkpqhqK+2vcTL0tPLxLy1raael4+IgHlxamJbU09XXmVtdHuDipGZoKeutr3Ey9LZ4Oft9Pv///////////////////////////338Orj3NXOx8C5saqjnJSNhn93cGhhWlJVXGRrcnqBiZCYn6eutb3Exr+3sKmhmpKLhHx1bmZfV1BXX2ZtdHyDipGZoKeutbzDytHY3uXs8vn//////////////////////////////////vjx6+Te19DJwru0raafmJCJgntzbGVeVk9IQDk/Rk1UW2JpcHd+hYyTmqGosLe+xczT2uHo5N3Wz8jBurOspZ6XkImCe3RtZl9XUFdeZWxzeoGIj5WcoqitsLCuqaSdl5CJgnt0bWhvd356c2trcnmAh46VnKOqsbi/xs3U08vEvLWtpp6Xj4iAeXFqYltTUVhfZ252fYSMk5qiqbC3v8bN1Nvj6vH3/v////////////////////////////rz7ebe19DJwruzrKWdlo+HgHlxamNbVFRbY2pxeYCIj5eepq20vMPFvbaup6CYkYqCe3RsZV1WUVlgaG92fYWMk5qiqbC3vsXN1Nvh6O/2/P///////////////////////////////////PXu5+Ha08zFvbavqKGakouEfXVuZ19YUUlCOkFIT1ZeZWxzeoGIj5adpKuyucDHztXc4+rn4NnSy8S9tq+noJmSi4R9dm9oYVpTVFtiaXB3foWLkpieo6apqaejn5mTjYZ/eHFrZm1zd3Zwam10e4KKkZifpq20u8LJ0NfTy8S8ta2mnpePiIB5cWpiW1NRWWBob3d+ho2UnKOqsrnByM/W3uXs8/r//////////////////////////////fbv6OHa0svEvLWupp+YkImBenJrZFxVU1piaXF4f4eOlp2lrLS7w8S9ta6mn5eQiIF6cmtjXFVTWmJpcHh/ho6VnKSrsrnByM/W3eTr8vn/////////////////////////////////////+PHq49zVzsfAuLGqo5yUjYZ+d29oYVlSS0M9REtSWWBnbnV8g4qRmKCnrrW8w8rR2N/m7eni29TNxr+4saqjnJWOh4B5cmtkXVZSWWBmbXR7gYeNk5icn6GhoJ2ZlI6Jgnx1bmhjaW1wb2tpcHd+hYyTmqGor7a9xMzT2tPLxLy1raael4+IgHlxamJbU1JaYWlwd3+GjpWdpKyzu8LJ0djf5+71/f//////////////////////////////+PHq49vUzcW+tq+noJmRioJ7c2xlXVZSWWFocHd/ho6VnaSss7vCw7y0raWelo+IgHlxamJbV1ZcY2pyeYCIj5eepa20u8PK0djg5+71/P/////////////////////////////////////79O3m39fQycK6s6yknZaOh4B4cWliW1NMRD9GTlVcY2pxeH+GjZSboqmwt77FzNPa4unw7OXe19DJwru0raafmJGJgnt0bWZfWFFWXGNqcXd9g4mOkpaYmpqZlpOOiYR+eHJrZV5jZmhoZWtyeoGIj5adpKuyucDHztXa08vEvLWtpp6Xj4iAeXFqYltTU1piaXF4gIePlp6lrLS7w8rS2eHo8Pf+///////////////////////////////68+vk3NXOxr+3sKihmpKLg3x0bWVeVlFZYGhvd36GjZWcpKuzusLCu7OspZ2Wjod/eHBpYV9eXVxka3N6gomRmJ+nrrW9xMzT2uHp8Pf+//////////////////////////////////////727+jh2dLLw7y1raael5CIgXlyamNcVE1FQklQV15lbHN6gYiQl56lrLO6wcjP1t3k6/Lv6OHZ0svEvbavqKGak4yFfndwaWJbVFJZYGZsc3h+g4iMj5GSkpGPjIiEf3l0bmdhWlxfYWBnbnV8g4qRmJ+mrbS8w8rR2NrTy8S8ta2mnpePiIB5cWpiW1NTW2JqcXmAiI+XnqattbzEy9Pa4enw+P////////////////////////////////v07OXd1s7Hv7iwqaGakouDfHRtZV5WUVhgZ292foWNlJyjq7K6wcK6s6uknJWNhn53cGhmZmZlYmVsdHuDipGZoKivt77GzdTc4+ry+f////////////////////////////////////////jx6eLb08zFvbaup5+YkYmCenNrZFxVTUZFTFNaYWhvdn2Ei5KZoKeutbzDytLZ4Ofu9fHq49zVzsfAubKrpJ2Wj4iBenNsZV5YUVZcYmhuc3h9gYWIiouLioiFgn55dG9pY11XVlhbY2pxeH+GjZSboqmwt77FzNPa2tPLxLy1raael4+IgHlxamJbU1RbY2pyeYGIkJefpq61vcTM09vi6vH5/////////////////////////////////PTt5d7Wz8fAuLGpopqTi4R8dW1mXldRWGBnb3Z+hY2UnKOrsrrBwbqyq6OclI2FfnZvbm5ubWxoZm10fIOLkpqhqbC4v8bO1d3k7PP7////////////////////////////////////////+vLr49zUzca+t6+ooJmRioJ7dGxlXVZOR0dOVVxjanF4gIeOlZyjqrG4v8bN1Nvi6fD39O3m39jRysK7tK2mn5iRioN9dm9oYltVUVheY2luc3d7foGCg4ODgX98eHRvamReWVNQV15lbHN6gYiPlp2krLO6wcjP1t3a08vEvLWtpp6Xj4iAeXFqYltTVFtjanJ5gYiQl5+mrrW9xMzT2+Lq8fn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1FYYGdvdn6FjZSco6uyusHBurKro5yUjYV+dnZ2dXV1c21nbXV8hIuTmqKpsbjAx8/W3uXt9Pv////////////////////////////////////////78+zk3dXOxr+3sKihmZKKg3t0bGVdVk5HSlFYX2ZtdHuCiZCXnqWss7rCydDX3uXs8/r27+jh2tPMxb63sKmim5SNh4B5c2xlX1lTU1leY2htcXR3eXt8fHt6eHVxbWlkX1pUTlNaYWhvdn2Ei5KZoKeutbzDytHY39rTy8S8ta2mnpePiIB5cWpiW1NUW2NqcnmBiJCXn6autb3EzNPb4urx+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wcG5sqqjm5SMhX5+fX19fXx4cWludX2EjJOboqqxucDHz9be5e30/P////////////////////////////////////////v07OXd1s7Hv7iwqaGakouDfHRtZV5WT0dMU1phaG93foWMk5qhqK+2vcTL0tng5+71/Pny6+Td1s/IwbqzrKWel5GKg312cGpjXlhSVFleYmZqbXBydHR0dHNxbmtnY15aVE9OVVxjanF4f4aNlJyjqrG4v8bN1Nvi2tPLxLy1raael4+IgHlxamJbU1RbY2pyeYGIkJefpq61vcTM09vi6vH5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnBwbmyqqOblIyFfn59fX19fHhxaW51fYSMk5uiqrG5wMfP1t7l7fT8////////////////////////////////////////+/Ts5d3Wzse/uLCpoZqSi4N8dG1lXlZPSE9WXWRrcnmAh46VnKOqsbnAx87V3OPq8fj//PTt5t/Y0crDvbavqKGblI6HgXp0bmhiXVdSU1hcYGNnaWtsbW1sa2lnZGFdWVRPSlFYX2ZtdHuCiZCXnqWss7rByM/W3uLa08vEvLWtpp6Xj4iAeXFqYltTVFtjanJ5gYiQl5+mrrW9xMzT2+Lq8fn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucHBurKro5yUjYV+dnZ2dXV1c21nbXV8hIuTmqKpsbjAx8/W3uXt9Pv////////////////////////////////////////78+zk3dXOxr+3sKihmZKKg3t0bGVdVk5KUVhfZ251fIOKkZifpq20u8LJ0Nfe5ezz+//+9/Dp4tvUzcfAubKrpZ6YkYuFfnlzbWdiXVhTUVZZXV9iZGVlZWVkYmBdWlZSTklMU1phaG92fYSMk5qhqK+2vcTL0tng4trTy8S8ta2mnpePiIB5cWpiW1NUW2NqcnmBiJCXn6autb3EzNPb4urx+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wcG6squjnJSNhX52b25ubm1saGZtdHyDi5KaoamwuL/GztXd5Ozz+/////////////////////////////////////////ry6+Pc1M3GvrevqKCZkYqCe3RsZV1WTk1UW2JpcHd+hYyTmqGpsLe+xczT2uHo7/b9///68+zl3tfQysO8tq+popyVj4mDfXdybWdiXllVUVNWWFtcXV5eXVxbWVZTUExISE9WXWRrcnmAh46VnKOqsbi/xs7V3OPi2tPLxLy1raael4+IgHlxamJbU1RbY2pyeYGIkJefpq61vcTM09vi6vH5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnBwrqzq6SclY2GfndwaGZmZmViZWx0e4OKkZmgqK+3vsbN1Nzj6vL5////////////////////////////////////////+PHp4tvTzMW9tq6nn5iRiYJ6c2tkXFVNT1deZWxzeoGIj5adpKuyucDHztXc4+vy+f////327+jh2tTNxsC5s6ymoJmTjoiCfXdybWhjX1tXVFFRU1VWVldWVVRST0xJRkNKUVhfZm11fIOKkZifpq20u8LJ0Nfe5eLa08vEvLWtpp6Xj4iAeXFqYltTVFtjanJ5gYiQl5+mrrW9xMzT2+Lq8fn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucHCu7OspZ2Wjod/eHBpYV9eXVxka3N6gomRmJ+nrrW9xMzT2uHp8Pf+//////////////////////////////////////727+jh2dLLw7y1raael5CIgXlyamNcVE1SWWBnbnV8g4qRmaCnrrW8w8rR2N/m7fT7//////ny6+Te19HKw723sKqknpiSjYeCfHdzbmpmYl5bWFZUU1JRUVFRUE1KRkI/Rk1UW2JpcHd+hYyTmqGor7a+xczT2uHo4trTy8S8ta2mnpePiIB5cWpiW1NUW2NqcnmBiJCXn6autb3EzNPb4urx+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wcO8tK2lnpaPiIB5cWpiW1dWXGNqcnmAiI+XnqWttLvDytHY4Ofu9fz/////////////////////////////////////+/Tt5t/X0MnCurOspJ2WjoeAeHFpYltTTlVcY2pxeH+GjZSboqmwt77FzNPb4unw9/7//////PXu6OHb1M7Hwbu0rqmjnZeSjIeCfXh0cGxoZWJfXVxaWVlZWVlXVFBMRkFIT1ZdZWxzeoGIj5adpKuyucDHztXc4+ni2tPLxLy1raael4+IgHlxamJbU1RbY2pyeYGIkJefpq61vcTM09vi6vH5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnBxL21rqafl5CIgXpya2NcVVNaYmlweH+GjpWcpKuyucHIz9bd5Ovy+f/////////////////////////////////////48erj3NXOx8C4saqjnJSNhn53b2hhWVJQV15lbHN6gYmQl56lrLO6wcjP1t3k6/L5////////+fLs5d7Y0svFv7mzraeinJeSjIiDfnp2cm9saWdlY2FhYGBgYF5bVlFLRUtSWWBnbnV8g4qRmJ+mrrW8w8rR2N/m6eLa08vEvLWtpp6Xj4iAeXFqYltTVFtjanJ5gYiQl5+mrrW9xMzT2+Lq8fn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucHFvbavp6CYkYqCe3NsZV1WUVlgaG92fYWMk5qiqbC3vsXN1Nvh6O/2/P///////////////////////////////////PXu5+Ha08zFvbavqKGakouEfXVuZ19YUVNaYWhvdn2Ei5KZoKeutbzDytLZ4Ofu9fz////////89u/p4tzW0MnEvriyrKeinJeSjomFgX15dnNwbmxqaWhoaGhnZWFcVk9JTVVcY2pxeH+GjZSboqmwt77FzNPa4ejp4trTy8S8ta2mnpePiIB5cWpiW1NUW2NqcnmBiJCXn6autb3EzNPb4urx+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wca+t7CooZqSi4R8dW1mX1dQV19mbXR8g4qRmaCnrrW8w8rR2N7l7PL5//////////////////////////////////748evk3tfQycK7tK2mn5iQiYJ7c2xlXlZPVVxjanF4gIeOlZyjqrG4v8bN1Nvi6fD3/v////////758+3m4NrUzsjCvLeyrKeinZiTj4uHg4B9end1c3JwcG9vb29rZmBaU0xQV15lbHN6gYiPlp6lrLO6wcjP1t3k6+ni2tPLxLy1raael4+IgHlxamJbU1RbY2pyeYGIkJefpq61vcTM09vi6vH5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnBx8C5saqim5SMhX52b2hgWVJVXWRrcnqBiI+WnaSrsrnAx87U2+Lo7vT6////////////////////////////////+vTt5+Ha083Gv7ixqqOclY6HgHlxamNcVFFYX2ZtdHuCiZCXnqWss7rCydDX3uXs8/r//////vz59/Tx7+vk3tnTzcfCvLexrKejnpmVkY2Kh4OBfnx6eXh3d3d3dnFqY1xVTVNaYWhvdn2Ei5KZoKeutbzDytHY4Ofu6eLa08vEvLWtpp6Xj4iAeXFqYltTVFtjanJ5gYiQl5+mrrW9xMzT2+Lq8fn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucHJwbqzq6SdlY6Hf3hxamJbVFNbYmlwd36FjJSboaivtr3DytHX3uTq8Pb7//////////////////////////////v17+nj3dbQycO8ta6noZqTjIV9dm9oYVpTU1phaHB3foWMk5qhqK+2vcTL0tng5+71/P///fr39fLw7ero5uTj3dfSzMfBvLeyraikoJyYlJGNioiFg4KAf39+fn57dGxlXVZOVVxjanF4f4eOlZyjqrG4v8bN1Nvi6fDp4trTy8S8ta2mnpePiIB5cWpiW1NUW2NqcnmBiJCXn6autb3EzNPb4urx+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wcrDu7StpZ6XkIiBenNrZF1WUVhgZ251fIOKkZiepayzucDGzdPZ3+Xr8fb7///////////////////////////79fDq5d/Z0szGv7myq6Sel5CJgnt0bWZfWFBWXWRrcnmAh46VnKOqsrnAx87V3OPq8fj++/j28/Du6+nm4+He3dvb29fRzMfBvLizrqqmop6al5SRj4yLiYiHhoaGgXpza2RdVVFYX2ZtdHuCiZCXnqWss7rByNDX3uXs8eni2tPLxLy1raael4+IgHlxamJbU1RbY2pyeYGIkJefpq61vcTM09vi6vH5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnBzMS9tq+noJmSioN8dW5mX1hRVl1ka3J5gIeOlZuiqa+2vMLJz9Xb4ebs8fb6///////////////////////++vXw6+bg2tTOyMK7ta6ooZqUjYZ/eHFqY1xVUllgZ251fIOKkZifpq20u8LJ0Nfe5ez0+ff08e/s6efk4d/c2tfV1NPT1NbRzMfCvrm0sKyopaGem5iWlJKQj46NjIV+d3BpYltUU1phaG93foWMk5qhqK+2vcTL0tng5+7x6eLa08vEvLWtpp6Xj4iAeXFqYltTVFtjanJ5gYiQl5+mrrW9xMzT2+Lq8fn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucHOxr+4samim5SMhX53cGliW1RTW2Fob3Z9hIuRmJ6lq7K4vsTK0Nbc4ebr8PT4/P///////////////////Pj07+rm4NvV0MrEvrexq6Sel5CKg3x1bmdhWlNUW2JpcHd+hYyTmqKpsLe+xczT2uHo7/Xy8O3q6OXi4N3a2NXT0M7NzMzNztDSzcjDv7u3s6+rqKWioJ2bmZiWlpGKg3t0bWZfWFFWXWRrcnmAh46VnKOqsbjAx87V3OPq8fHp4trTy8S8ta2mnpePiIB5cWpiW1NUW2NqcnmBiJCXn6autb3EzNPb4urx+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wc/Iwbqyq6Sdlo+IgXpza2RdVlFYXmVsc3qAh46Um6GnrrS6wMbL0dbc4eXq7vL2+fz+///////////++/j18u7p5eDb1tDLxb+5s62noJqTjYaAeXJrZF5XUFdeZWxzeoGIj5adpKuyucDHztXc5Ovx7uvp5uPh3tvZ1tPRzszJx8XExMXHyc3QzsnFwb25tbKvrKmnpKKhn5yVjoeAeXJrZF1WUVhfZ251fIOKkZifpq20u8LJ0Nfe5ezz8eni2tPLxLy1raael4+IgHlxamJbU1RbY2pyeYGIkJefpq61vcTM09vi6vH5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnB0crDvLWup5+YkYqDfHVuZ2BZUlVbYmlwdn2EipCXnaOpr7W7wcbM0dbb3+To6+/y9ff5+vv8+/v6+ff08u/r5+Pf2tXQy8bAurWvqaOclpCJg3x1b2hhW1RTWmFob3Z9hIuSmaCnrrW8w8rR2N/m7ern5OHf3NrX1NLPzMrHxcK/vr29vsDDxsrOz8vHw8C8ubazsK6rqqihmpOLhH12b2hhWlNUW2JpcHd+hYyTmqGosLe+xczT2uHo7/bx6eLa08vEvLWtpp6Xj4iAeXFqYltTVFtjanJ5gYiQl5+mrrW9xMzT2+Lq8fn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucHUzMW+t7CpopuUjYZ/eHFqY1xVUlhfZmxzeYCGjJOZn6Wrsba8wcbL0NXZ3eHl6Ovu8PHz9PT09PPx7+3r6OTh3dnU0MvGwLu2sKqknpiSjIV/eXJrZV5XUVZdZGtyeH+GjZSboqmwt77FzNPb4unn4+Dd2tjV09DNy8jFw8C9u7i2tba3ubzAxMnO0s7KxsPAvLq3tbOspZ6XkImCe3RtZl9YUVdeZWxzeoGIj5adpKuyucDHztXc4+ry+PHp4trTy8S8ta2mnpePiIB5cWpiW1NUXGNrcnqBiZCYn6eutr3FzNTb4+ry+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wdbPyMG6s6uknZaPiIJ7dG1mX1lSVVtiaW91fIKIjpSaoKassbe8wcbKz9PX297h5Obo6uvs7ezs6+ro5uTh3trX087KxcC7trGrpaCalI6IgXt1bmhhW1RTWWBnbnV7gomQl56lrLO6wcjP1t3k5uHd2dbT0c7MycbEwb68uba0sa+urq+ytbm+w8nP1NDNysbDwb64saqjm5SNhn94cWpjXFVSWWBnbnV8g4qRmaCnrrW8w8rR2N/m7fT48eni2tPLxLy1raael4+IgHlxamJbU1RcY2tyeoGJkJifp662vcXM1Nvj6vL5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnB2NHKw7y1rqegmZKLhX53cGljXFVRWF5la3F4foSKkJaboaessba7wMTJzdHU19rd3+Hj5OXl5eXk4+Hf3drX1NDMyMS/uraxq6agm5WPiYN9d3FqZF5XUFZdZGpxeH+FjJOaoaivtr3Ey9LZ4OXg29fTz8zKx8XCv726t7Wyr62qqKanqKuvtLm/xcvS19TQzcrDvLWup6CZkouEfXZvaGFZUlVcY2pxeH+GjZSboqmwt77FzNPa4unw9/jx6eLa08vEvLWtpp6Xj4iAeXFqYltTVFxja3J6gYmQmJ+nrra9xczU2+Pq8vn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucHb1M3Gv7ixqqOclY6IgXpzbWZgWVJUWmFnbXN5f4WLkZecoaessbW6vsLGys3Q09bY2tvc3d7d3dzb2tjV09DNycbCvrm1sKumoZuWkIqFf3lzbWZgWlNTWmBnbnR7goiPlp2kq7K4v8bN1Nvi4NrV0MzJxcPAvru4trOwrquopqOhn5+hpKmutLrByM7V2tXPyMG6s6uknZaPiIF6c2xlXldQV15lbHN6gYmQl56lrLO6wcjP1t3k6/L5+PHp4trTy8S8ta2mnpePiIB5cWpiW1NUXGNrcnqBiZCYn6eutr3FzNTb4+ry+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wd3Wz8jCu7Stpp+YkouEfndwamNdVlBWXWNpb3V7gYaMkZecoaarr7S4vMDDx8rMz9HT1NXW1tbW1dTS0M7MycbDv7u3s6+qpaCblpGLhoB6dG5oYlxWUVdeZGtxeH6FjJKZoKeutbvCydDX3uHb1dDLxsK/vLm2tLGvrKmnpKGfnJqXmJqepKqwt77Ey9LW0szFvrewqaKblI2Gf3hxaWJbVFNaYWhvdn2Ei5KZoKeutbzDytLZ4Ofu9fz48eni2tPLxLy1raael4+IgHlxamJbU1RcY2tyeoGJkJifp662vcXM1Nvj6vL5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnB4NnSy8W+t7CpopyVjoiBenRuZ2FaVFJYXmRqcHZ8gYeMkZaboKWprrK2ub3Aw8XIycvNzs7Pz87NzMvJx8XCv7y5tbGtqaSgm5aRi4aBe3VwamReWFJVW2JobnV7gomPlpyjqrG4v8XM09rh3NbQysXAvLi1sq+tqqiloqCdmpiVkpCQlJmfpq20u8LIzc7Mx8G7tK2mn5iRioN8dW5nYFlSVVxjanF5gIeOlZyjqrG4v8bN1Nvi6fD3/vjx6eLa08vEvLWtpp6Xj4iAeXFqYltTVFxja3J6gYmQmJ+nrra9xczU2+Pq8vn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucHj3NXOyMG6s6ymn5iSi4V+eHJrZV5YUlRaYGZrcXd8gYeMkZaan6Onq6+ztrm8vsDCxMXGx8fHx8bFxMLAvru4tbKvq6ejnpqVkIuGgXx2cGtlX1lTU1lfZmxyeX+FjJOZoKettLvCyM/W3d/Z0szGwLq1sa6rqKajoZ6bmZaTkY6LiYmPlZyjqrG3vcLGx8bCvbexqqOclY6IgXlya2RdVlFYX2ZtdHuCiZCXnqWss7rCydDX3uXs8/r/+PHp4trTy8S8ta2mnpePiIB5cWpiW1NUXGNrcnqBiZCYn6eutr3FzNTb4+ry+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5webf2NLLxL22sKmjnJWPiYJ8dm9pY11XUVVbYWdscnd8gYaLkJSZnaGlqKyvsrW3ubu8vr+/wMC/v768u7m3tLKvq6ikoJyYlI+LhoF8dnFsZmBaVVFXXWNqcHZ9g4mQlp2jqrG3vsXL0tng3NXPyMG7tbCrp6Shn5yal5SSj4yKh4SChIuSmaCnrbO4vL/Av7y3sqymoJmTjIV+d3BpYltUU1phaXB3foWMk5qhqK+2vcTL0tng5+71/P/48eni2tPLxLy1raael4+IgHlxamJbU1RcY2tyeoGJkJifp662vcXM1Nvj6vL5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnB6eLb1c7HwbqzraagmZONhoB5c21nYVtVUVZcYmdscnd8gYWKjpOXm56ipairrbCytLW2t7i4uLi3trW0srCtq6iloZ6alpKOiYWAe3ZxbGZhW1ZQVlxiaG50eoGHjZSaoKeutLvByM/V3OHa08zFvrexq6WhnZqYlZKQjYuIhYOAfXuCiI+WnKKorbK1t7i3tbGtqKKclo+Ignt0bWZfWFFWXWRrcnmAh46VnKOqsrnAx87V3OPq8fj///jx6eLa08vEvLWtpp6Xj4iAeXFqYltTVFxja3J6gYmQmJ+nrra9xczU2+Pq8vn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucHs5d/Y0cvEvbewqqSdl5GKhH54cmxmYFpUUVdcYmdscXZ7f4SIjJCUmJueoaSmqausrq+wsLGxsLCvrqyqqKakoZ6bl5SQjIiDf3p1cGxmYVxWUVVbYGZscnh+hYuRmJ6kq7G4vsXM0tnf39jQycK7tK2moJuWk5GOi4mGhIF+fHl2eH+FjJKYnaOnq66wsbCuq6einZiRi4V+eHFqY1xVUllgZ251fIOKkZifpq20u8LJ0Nfe5ez0+///+PHp4trTy8S8ta2mnpePiIB5cWpiW1NUXGNrcnqBiZCYn6eutr3FzNTb4+ry+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5we/p4tzVzsjBu7SuqKGblY6Ignx2cGplX1lUUldcYmZrcHV5foKGio2RlJeanZ+ho6Wmp6ipqampqKempaOhn52al5SRjYmFgX15dHBrZmFcVlFUWmBla3F3fYOJj5WcoqivtbvCyc/W3OPe1s/IwLmyqqOclpCMioeEgn99end1cm90e4GHjZOYnaGkp6mpqKekoZyYko2HgXt0bmdgWVNVXGJpcHd+hYyTm6KpsLe+xczT2uHo7/b9///48eni2tPLxLy1raael4+IgHlxamJbU1RcY2tyeoGJkJifp662vcXM1Nvj6vL5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnB8+zm39jSy8W/uLKspZ+Zk42HgXt1b2lkXllUUldcYWZqb3N4fICDh4qNkJOWmJqcnp+goaGioqGhoJ+dnJqYlZOQjYqGg397d3NuamVgW1ZRVFpfZGpwdnuBh42TmaCmrLO5v8bM09ng5d3Wzse/uLCpoZqTjIWDgH17eHZzcG5ranF3fYOIjZKXmp2goaKhoJ2alpKNiIJ9dnBqZF1WUVhfZWxzeoGIj5adpKuyucDHztXc5Ovy+f////jx6eLa08vEvLWtpp6Xj4iAeXFqYltTVFxja3J6gYmQmJ+nrra9xczU2+Pq8vn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucH28Onj3NbPycO8trCpo52XkYuFf3p0bmlkXllUUVZbYGRpbXF1eX2AhIeKjI+Rk5WWmJmZmpqampmYl5aVk5GOjImGg4B8eXVxbWhkX1tWUVRaX2Rqb3V6gIaMkpiepKqwt73DytDW3ePl3dbOx7+4sKmhmpKLhH15dnRxbmxpZ2RmbHJ4foOIjJCUlpiampmYlpOQjIeDfXhybGZgWVNUW2Fob3Z9hIuSmaCnrrW8w8rR2N/m7fT7////+PHp4trTy8S8ta2mnpePiIB5cWpiW1NUXGNrcnqBiZCYn6eutr3FzNTb4+ry+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wfrz7ebg2tPNx8C6tK6oopyWkIqEf3l0bmlkXllUUVVaXmNna29zdnp9gIOFiIqMjY+QkZKSk5OSkpGQj42LiYeFgn98eXZybmpmYl5ZVVBVWl9kaW90en+Fi5CWnKKorrS7wcfO1Nrh5+Xe1s/HwLmxqqOclY6HgHlybWpnZWJgXWJobnN4fYKGio2PkZKTkpGPjYmGgX14c21oYltVUVheZWtyeYCHjpWcoqmwt77FzNTb4unw9/7////48eni2tPLxLy1raael4+IgHlxamJbU1RcY2tyeoGJkJifp662vcXM1Nvj6vL5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnB/ffx6uTe19HLxL64sqymoJqVj4mDfnl0bmlkX1pVUVRYXWFlaGxvc3Z5fH6BgoSGh4mKiouLi4uKiYmHhoSCgH57eHVyb2xoZGBcWFNRVltgZWlvdHl/hIqQlZuhp62zub/Fy9LY3uXr5t/X0MnCurOspZ6YkYqDfHVvaGJeW1lXXWNobnN3e3+DhoiKi4uLioiGg397d3JtaGNdV1FVW2Job3V8g4qRmJ+lrLO6wcjP1t3k6/L5//////jx6eLa08vEvLWtpp6Xj4iAeXFqYltTVFxja3J6gYmQmJ+nrra9xczU2+Pq8vn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucH/+/Xu6OLb1c/Jw723sauln5mUjomDfnl0bmplYFtXUlJWWl5iZWlsb3J0d3l7fX+AgYKDg4SEg4OCgYB/fXt5d3Ryb2xoZWFeWlZSU1dcYGVqb3R5f4SJj5SaoKarsbe9w8nP1tzi6e/o4dnSy8S9tq+ooZqTjYZ/eXJsZl9ZU1NYXmNobXF1eXx/gYKDhIOCgX98eXVxbGhjXVhTU1pgZmxzeYCGjZSboaivtr3Ey9LZ4Ofu9fz/////+PHp4trTy8S8ta2mnpePiIB5cWpiW1NUXGNrcnqBiZCYn6eutr3FzNTb4+ry+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wf//+fLs5t/Z083Hwbu1r6qknpmTjomDfnl0b2pmYV1YVFBUWFtfYmVoa21wcnR2d3l6e3x8fHx8e3t6eXd2dHJwbWtoZWJeW1dTUVVZXWJma3B1en+EiY+UmZ+lqrC2vMLIztTa4Obt8erj3NXOx8C5squknpeQioN9dnBqZF5YUlNYXWJna29ydXh6e3x8fHt5eHVybmtmYl1YU1JYXmRqcHZ9g4qQl56kq7K5wMfO1dzi6fD3/v/////48eni2tPLxLy1raael4+IgHlxamJbU1RcY2tyeoGJkJifp662vcXM1Nvj6vL5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnB///99vDq5N7Y0szGwLq0r6mjnpmTjomEf3p1cGxnY19bV1NRVVhbXmFkZmlrbW9wcXJzdHR1dXR0c3JxcG5sa2hmZGFeW1hUUVNXW19jaGxxdnp/hImPlJmfpKqvtbvAxszS2N7k6/Hz7OXf2NHKw7y1rqihmpSNh4F6dG5oY11XUlNYXGBlaGtucHJ0dHV0c3JwbmtoZGBcV1NSWF1jaG51e4GHjpSboaiutbzDytHY3+Xs8/r///////jx6eLa08vEvLWtpp6Xj4iAeXFqYltTVFxja3J6gYmQmJ+nrra9xczU2+Pq8vn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucH////69O7o4tzW0MrFv7mzrqmjnpmTjomEgHt2cm1pZWFdWVZSUVRXWl1fYmRlZ2lqa2xtbW1tbW1sa2poZ2VjYV9cWldUUVNWWl1hZWlucnd7gIWKj5SZn6Spr7S6wMXL0dfd4+nv9fbv6OHa083Gv7iyq6WemJGLhX95c21oYl1YU1JWWl5hZGdpa2xtbW1sa2lnZGFeWlZRU1hdYmhtc3l/hYuRmJ6lq7K4v8bN1Nvh6O/2/f//////+PHp4trTy8S8ta2mnpePiIB5cWpiW1NUXGNrcnqBiZCYn6eutr3FzNTb4+ry+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wf/////58+3n4dvVz8nEvrizrqmjnpmUj4qFgXx4c29rZ2NgXFlWU1BTVlhaXF5gYWNjZGVlZmZlZWRjYmFgXlxaWFVTUFNWWV1gZGhscHR4fYGGi5CVmZ6kqa60ub/EytDW2+Hn7fP5+fLr5N3X0MnCvLWvqKKclY+Jg314cm1nYl5ZVFBUV1tdYGJkZWVmZWVkYmBdWldUUFRZXmJobXJ4fYOJkJacoqmvtrzDydDX3uTr8vn////////48eni2tPLxLy1raael4+IgHlxamJbU1RcY2tyeoGJkJifp662vcXM1Nvj6vL5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dQWF9nbnZ9hYyUm6OqsrnB//////338evl39rUzsnDvrizrqmjnpqVkIuHgn56dnJuamZjX1xZVlRSUVNVV1haW1xdXl5eXl5eXVxbWlhXVVNRUlRXWl1gY2dqbnJ2en6Dh4yQlZqfpKmutLm+xMnP1drg5uzy+P789e7n4drTzcbAubOspqCalI6Ign13cm1oY19aV1NRVFZZW1xdXl5eXVxbWVZUUFNXW19kaG1yd32CiI6UmqCmrLO5wMbN09rh5+71/P////////jx6eLa08vEvLWtpp6Xj4iAeXFqYltTVFxja3J6gYmQmJ+nrra9xczU2+Pq8vn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfV1BYX2dudn2FjJSbo6qyucH///////z28Ork39nTzsjDvrizrqmkn5qWkY2IhIB8eHRxbWpmY2BeW1lWVFJQUVJUVVVWVldXVlZVVFRSUVFSVFZZW15hZGdqbXF1eHyAhImNkpaboKWqr7S5vsTJztTa3+Xr8Pb8///48evk3dfQysO9t7CqpJ6Yk42Hgn13c25pZWFdWVZTUVFTVVZWV1ZWVVNSUVRWWl1hZWluc3h9goeNk5iepauxt73EytHX3uTr8fj/////////+PHp4trTy8S8ta2mnpePiIB5cWpiW1NUXGNrcnqBiZCYn6eutr3FzNTb4+ry+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZl9XUFhfZ252fYWMlJujqrK5wf////////r17+nj3tjTzsjDvri0r6qloJyXk46KhoJ+e3d0cG1qZ2ViYF1bWVhWVVRTUlFRUVFRUVJTVFVXWFpcXmBiZWhrbnF0eHt/g4eLj5OYnKGlqq+0ub7Eyc7U2d/k6vD1+/////v17ufh29TOx8G7ta+po52YkoyHgn14dG9rZ2RgXVpYVlRTUlFRUVJTVFZYW11gZGdrb3R5fYKHjZKYnaOpr7W7wcfO1Nvh6O71/P/////////48eni2tPLxLy1raael4+IgHlxamJbU1RcY2tyeoGJkJifp662vcXM1Nvj6vL5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5mX1dRWF9nbnZ9hYyUm6OqsrnB//////////n07ujj3tjTzsjDvrm0sKumop2ZlZGNiYWBfnp3dHFubGlnZWNhX15cW1paWVlYWFlZWltbXF5fYWNlZ2psb3F0eHt+goWJjZGVmZ6ip6uwtbq/xMnO1Nne5Onv9fr///////jy6+Xe2NLLxb+5s62oopyXko2Ig356dnJuamdkYV9dW1pZWVhZWVpcXV9iZGdrbnJ2en6DiI2Sl52iqK2zucDGzNLY3+Xs8vn///////////jx6eLa08vEvLWtpp6Xj4iAeXFqYltYWFxja3J6gYmQmJ+nrra9xczU2+Pq8vn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11bmZfWFhYX2dudn2FjJSbo6qyucH//////////vnz7ejj3tjTzsnEv7q1sayoo5+bl5OPi4iEgX57eHVzcG5samhnZWRjYmFgYGBgYGBhYmNkZWdoamxucXN2eHt+gYWIjI+Tl5ugpKitsba7wMTJztPZ3uPp7vT5/////////Pbv6eLc1tDKxL64sq2nopyXko6JhIB8eHRxbmtpZmRjYmFgYGBhYmNlZmlrbnF1eHyAhImOkpedoqetsri+xMrQ1tzi6e/2/P//////////+PHp4trTy8S8ta2mnpePiIB5cWpiYGBgYGNrcnqBiZCYn6eutr3FzNTb4+ry+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXVuZmBgYGBgZ252fYWMlJujqrK5wf///////////vjz7ejj3tjTzsrFwLu3sq6ppaGdmZaSj4uIhYJ/fHp3dXNxb25sa2ppaWhoZ2doaGlpamttbm9xc3V4en1/goWIi4+TlpqeoqaqrrO3vMDFys/U2d7j6e7z+f7/////////+vPt5uDa1M7Iw723sqynop2Yk4+KhoJ/e3h1cnBtbGppaGhnaGhpamxtcHJ1eHt/goeLj5SYnaKnrbK3vcPIztTb4eft8/r////////////48eni2tPLxLy1raael4+IgHlxamdnZ2dnZ2tyeoGJkJifp662vcXM1Nvj6vL5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR9dW5nZ2dnZ2dnbnZ9hYyUm6OqsrnB/////////////fjz7ejj3tnUz8rGwb24tLCsqKSgnJmVko+MiYaDgX58enh3dXRycnFwb29vb29vcHFyc3R1d3l7fH+BhIaJjI+SlpmdoKSorLC0ub3CxsvQ1drf5Onu8/n+///////////99/Hr5d/Z083Iwry3sqyno56ZlZGNiYWCf3x5d3VzcnBvb29vcHFxc3V3eXx/goWJjZGVmZ6jp62yt7zCyM3T2d/l6/H3/f////////////jx6eLa08vEvLWtpp6Xj4iAeXFvb29vb29vb3J6gYmQmJ+nrra9xczU2+Pq8vn////////////////////////////////89e3m3tfPyMC5saqim5OMhH11b29vb29vb29vdn2FjJSbo6qyucH//////////////fjz7ejk39rV0MzHw766trKuqqajn5yZlpOQjYuIhoOCgH59e3p5eHd3d3Z2d3d4eHl6e31+gIKEhoiLjZCTlpmcoKOnqq6yt7u/w8jM0dXa3+Tp7vP5/v/////////////79e/p493Y0szHwry3sq2opJ+bl5OPjIiGg4B+fHp5eHd2dnd3eHl6fH6Ag4WJjI+Tl5ufpKmtsre8wsfM0tjd4+nw9vz/////////////+PHp4trTy8S8ta2mnpePiIB5dnZ2dnZ2dnZ2dnqBiZCYn6eutr3FzNTb4+ry+f////////////////////////////////z17ebe18/IwLmxqqKbk4yEfXZ2dnZ2dnZ2dnZ2fYWMlJujqrK5wf///////////////fjz7unk4NvW0s3JxMC8uLSwrammo5+cmZeUko+Ni4mHhYSDgYGAf35+fn5+fn+AgYGDhIaHiYuNj5KUl5qdoKOmqq2xtbm9wcXJztLX2+Dl6u/0+f7////////////////69O7o4t3X0czHwr24s66qpaGdmpaTj4yKh4WDgoB/fn5+fn9/gIKDhYiKjY+Tlpqeoqaqr7O4vcLHzNLX3eLo7vT6///////////////48eni2tPLxLy1raael4+IgH5+fn5+fn5+fn5+foGJkJifp662vcXM1Nvj6vL5/////////////////////////////////PXt5t7Xz8jAubGqopuTjIR+fn5+fn5+fn5+fn5+hYyUm6OqsrnB/////////////////vn07+rl4dzY08/Lx8O/u7e0sK2ppqOgnpuZlpSSkI6Ni4qJiIeGhoaFhYaGhoeIiYqLjY6QkpSXmZueoaSnqq2xtLi7v8PHy8/U2N3h5uvw9Pn+//////////////////748+3n4tzX0czHwr65tLCsqKSgnZmWk5GPjIuJiIeGhYWGhoeIiYuMj5GUlpqdoKSorLC0ub7Cx8zS19zi5+3z+P7///////////////nx6uLb08zEvbWupp+YkIqFhYWFhYWFhYWFhYWFhYqRmJ+nrra9xczU2+Pq8vn////////////////////////////////89e3m3tfPyMC5sqqjm5SNh4WFhYWFhYWFhYWFhYWHjZSco6uyusH//////////////////vr18Ovn4t7Z1dHNycXBvrq3s7CtqqeloqCdm5mXlpSTkZCPj46NjY2NjY2Oj5CQkZOUlpiZm56go6Woq66xtLe7vsLFys7S1tre4+fs8PX6//////////////////////348uzn4dzX0s3Iw7+6trKuqqejoJ2amJaUkpCPjo2NjY2Njo+QkpSWmJudoKSnqq6ytrq/xMjN0tfc4ufs8vf9////////////////+fLq49vUzcW+t6+ooZqUj42NjY2NjY2NjY2NjY2Nj5Sboqmwt77GzdTc4+vy+v////////////////////////////////317uff2NDJwbqzrKWel5GNjY2NjY2NjY2NjY2NjY6SmJ6lrLO7wv////////////////////r28e3o5N/b19PPy8jEwb26t7Sxrqypp6SioJ+dm5qZmJeWlZWVlJSVlZWWl5iZmpydn6GjpaeqrK+xtLe7vsHFyMzQ1Njc4OTp7fL2+/////////////////////////z38ezn4dzY087JxcC8uLWxraqnpKGfnZuZmJeVlZSUlZWWl5iZm52foqSnqq6xtbm9wcXJztPY3OLn7PH3/P/////////////////68+vk3dXOx8C5squln5mWlJSUlJSUlJSUlJSUlJSWmp+lrLK5wMfP1t3l7PP7/////////////////////////////////vbv6ODZ0svDvLWuqKKcl5WUlJSUlJSUlJSUlJSUlZicoqivtr3E//////////////////////z38+7q5uLe2tbSzsvIxMG+u7i1s7CurKqopqSjoaCfnp6dnJycnJycnZ6en6Cio6SmqKqsrrGztri7vsHEyMvP09ba3uLm6u/z+Pz///////////////////////////z38ezn4t3Y1M/Lx8O/u7e0sa6rqaakoqCfnp2cnJycnJ2en6GipKapq66xtLi7v8PHy8/U2d3i5+zy9/z///////////////////z07ebf2NDJw7y1r6mkoJ2cnJycnJycnJycnJycnJ2gpKqvtrzDytHY3+bu9fz/////////////////////////////////+PHp4tvUzca/ubKsp6KenJycnJycnJycnJycnJycnqKnrLO5wMb///////////////////////359PDs6OTg3NnV0s7LyMXCv7y6t7Wzsa+trKqpp6empaSkpKOjpKSkpaanqKmqrK2vsbO1uLq9v8LFyMvP0tbZ3eHl6e3x9fn+//////////////////////////////z38e3o497a1dHNycXCvru4tbKwraupqKelpKSjo6SkpaamqKqrrbCytbi7vsLFyc3R1drf4+jt8vf8/////////////////////vbv6OHa083GwLq0r6qnpKOjo6Ojo6Ojo6Ojo6OjpKeqr7S6wMbN1Nvi6fD3/v/////////////////////////////////68+zl3tfQycO9t7GsqKWko6Ojo6Ojo6Ojo6Ojo6SlqK2yt73Dyv/////////////////////////69vLu6ubj39zY1dLPzMnGxMG/vLq4trSzsrCvrq2srKurq6urq6ytra6vsLKztba4ury/wcTGyczP0tXZ3ODj5+vv8/f7//////////////////////////////////z38u7p5ODc19PQzMjFwr+8ube1srGvrq2sq6urq6usra6vsbO0t7m8v8LFyMzQ1Njc4OTp7vL3/P//////////////////////+fLr5N3X0MrEvrm1sa2rq6urq6urq6urq6urq6usrrG1ur/EytHX3uXr8vn///////////////////////////////////z17ufh2tPNx8G8t7KvrKurq6urq6urq6urq6urq6yvs7e8wsfO///////////////////////////9+fXx7enm4t/c2dbT0M3LyMbDwb+9vLq5t7a2tbSzs7OysrOzs7S1tre4ubu8vsDCxMbIy83Q09bZ3N/j5urt8fX5/f////////////////////////////////////348+/q5uLe2tbSz8zIxsPAvry6uLe1tLOzsrKzs7S0tbe4ury+wcPGyczP0tba3uLm6u/0+P3////////////////////////89e7o4dvVz8nEv7u3tbOysrKysrKysrKysrKysrO1t7u/xMnP1dvh6O/1/P////////////////////////////////////jx6+Te2NLMxsG9uba0srKysrKysrKysrKysrKytLa5vcLHzNL/////////////////////////////+/fz8O3p5uLf3NnX1NLPzcrJx8XDwsC/vr28u7u6urq6urq7u7y9vr/AwsPFx8nLzc/S1Nfa3eDj5unt8fT4/P////////////////////////////////////////759fDs6OTg3dnW0s/MysfFw8G/vr28u7q6urq6u7y9vsDBw8XIys3P09bZ3eDk6Ozw9fn+///////////////////////////48uvl39nUzsrFwb68urq6urq6urq6urq6urq6ury+wsXKz9Ta3+bs8vn//////////////////////////////////////PXv6OLc1tHMx8PAvbu6urq6urq6urq6urq6urq7vcDDyMzR1////////////////////////////////vr38/Ds6ebj4N7b2dbU0tDOzMvJyMbFxMTDwsLCwcHCwsLDxMXFxsjJy8zO0NLU19nc3uHk5+rt8PT3+/7////////////////////////////////////////////79/Lu6+fj4NzZ1tPRz8zKyMfFxMPCwsHBwsLCw8TFx8nKzM/R1NbZ3eDj5+vv8/f7//////////////////////////////z28Ork3tnU0MzIxcPCwcHBwcHBwcHBwcHBwcHCw8XIzNDU2d/k6vD2/P//////////////////////////////////////+fPt5+Hc1tLNysfEwsHBwcHBwcHBwcHBwcHBwcLEx8rO0tfc",Xe={"Drive housing":[[1.96351,1.3996],[1.33384,1.29402],[1.03207,1.09659],[.85127,.91631],[.68837,.89778],[.54863,.74346],[.45273,.6545],[.35681,.6545],[.26331,.52466],[.21152,.39272],[.15975,.39275],[.10798,.38936],[.06403,.2296],[.04758,.13093],[.03113,.13097],[.01467,.13093],[0,.05682],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],"Control housing + signature rail":[[1.19053,1.26323],[.80647,1.26324],[.41297,1.1228],[.29966,.44712],[.23972,.44709],[.17979,.44712],[.11987,.44712],[.05993,.44712],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]]};function le({size:e,corner:r=0,lip:i=1,section:a,dish:t}){const[n,o,h]=e;if(e.length!==3||!e.every(v=>Number.isFinite(v)&&v>0)||!Number.isFinite(r)||r<0||r>Math.min(n,o)/2||!Number.isFinite(i)||i<=0||i>Math.min(n/2,o/2,h))throw Error("Invalid plate dimensions");let c=[];if(a){if(a.length!==65||!a.every((q,Z)=>q.length===2&&q.every(Number.isFinite)&&q[0]>=0&&q[1]>=0&&q[1]<=Math.PI/2&&(!Z||q[0]<=a[Z-1][0]))||a[0][0]<=0||a.at(-1)[0]!==0)throw Error("Invalid edge section");const v=Array.from({length:257},(q,Z)=>{const X=a[0][0]*(Z/256)**2,x=a.findIndex(([d])=>d<=X);if(x<=0)return 0;const z=a[x-1][0],F=a[x][0];return(x-1+(z-X)/(z-F))/8});c=[...a.flat(),...v]}const{opening:s=0,radius:p=1,barrel:u=0}=t??{};if(![s,p,u].every(Number.isFinite)||s<0||u<0||s>=p||s+i>n/2||u+s+i>o/2||p-Math.sqrt(p*p-s*s)>=h)throw Error("Dish must fit within the plate");const y=Array.from({length:129},(v,q)=>{const Z=(s+.55)*q/128;return Z/Math.sqrt(Math.max(1,p*p-Z*Z))});return Object.freeze({size:Object.freeze([...e]),corner:r,lip:i,edge:Object.freeze(c),opening:s,barrel:u,slope:Object.freeze(y)})}const se=(e,r,i,a,t=0)=>le({size:[e,r,16.45],corner:11,lip:1.33,dish:{opening:i,radius:a,barrel:t}}),et=se(97.25,92,27.54,111.73),tt=se(197.5,181,72,399.3),ve=se(97.25,181,30.34,111.73,44.25),ne=[...Array.from({length:4},(e,r)=>({shape:et,centre:[67.825+r*100.25,-41]})),{shape:tt,centre:[117.95,98.5]},{shape:ve,centre:[268.325,98.5]},{shape:ve,centre:[368.575,98.5]}],rt=le({size:[408,408,34],corner:33,section:Xe["Drive housing"]}),nt=le({size:[496,408,34],corner:26,section:Xe["Control housing + signature rail"]}),at=Uint8Array.from(atob(_e.trim()),e=>e.charCodeAt(0)),E=[[.698,1],[.723,.989],[.737,.977],[.75,.944],[.753,.88],[.773,.22],[.778,.18],[.789,.14],[.811,.109],[.852,.082],[.922,.056],[1.02,.034],[1.16,.016],[1.33,.005],[1.5,8e-4],[1.65,0]],re=E.map(([e,r],i,a)=>{const t=o=>(a[o+1][1]-a[o][1])/(a[o+1][0]-a[o][0]),n=i&&i<a.length-1?2/(1/t(i-1)+1/t(i)):0;return`vec3f(${e.toFixed(7)},${r.toFixed(7)},${n.toFixed(7)})`}),it={stampBytes:at,engraving:`
struct CeramicOptics {reflection:vec4f,gradient:vec4f}
${$e}
${Qe}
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
 let knots=array<vec3f,${re.length}>(${re.join(",")});
 if(t<=knots[0].x){return vec2f(1,0);}
 for(var i=1u;i<${re.length}u;i++){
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
`,hull:`fn hull(p:vec2f)->f32{return min(box(p-vec2f(-208.2,0),vec2f(204),33),box(p-vec2f(252.2,0),vec2f(248,204),26));}
`,keyShade:`${Ne}
// Heights share the DOM keys' travel; project each caster onto the receiving plane.
fn keyShade(p:vec2f,ray:vec2f,level:f32)->f32{
 var visibility=0.0;
 for(var i=0u;i<7u;i++){
  let bits=u32(select(f.geo.w,f.extra.x,i>=4u));
  let travel=f32((bits>>((i%4u)*6u))&63u)*.25;
  let dz=level-travel;if(dz<=.01){continue;}
  let part=array<vec4f,7>(${ne.map(({centre:e,shape:r})=>"vec4f("+[...e,r.size[0]/2,r.size[1]/2].join(",")+")").join(",")})[i];
  let centre=part.xy;let half=part.zw;
  let corner=array<f32,7>(${ne.map(({shape:e})=>e.corner.toFixed(4)).join(",")})[i];
  if(all(abs(centre-r.pose.xy)<vec2f(.05))){continue;}
  let q=p-centre;
  let direct=occult(box(q+ray*dz,half,corner),max(.5,dz*.29));
  let ambient=occult(box(q,half,corner),max(.5,dz*.95));
  visibility=max(visibility,(direct*.70+ambient*.30)*smoothstep(0.0,4.0,dz));
 }
 return visibility;
}
`,ground:` if(k==6.0){
  let contact=occult(hull(world+ray*6.0),7.0);
  let shadow=occult(hull(world+ray*34.0),24.0);
  let opacity=.115*contact+.235*shadow;
  return vec4f(vec3f(.15,.14,.13)*opacity,opacity);
 }
`,housings:` if(shaped && r.shape.w>0.0){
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
`,wheel:` var gripGlint=0.0;
 if(k==1.0){
  let radius=h.x*.08;let rise=radius*1.28;
  var q=p;
  if(r.pose.w>0.0 && length(gripOffset(p,h.x))<radius*${E.at(-1)[0].toFixed(5)}+length(eye)*rise){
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
  let rimEnd=radius*${E[3][0]};
  let rimWidth=rimEnd-radius*${E[0][0]};
  gripGlint=rimReflection(length(delta)-rimEnd,rimWidth,unit(delta),H,L.xy*120.0,max(.1,fwidth(length(delta))));
  // From this point on the foot, wall or disc, find the highest angle blocked
  // by the same profile used for shading. Compare it to the softbox's angular span.
  let lightXY=rot(lamp.xy-r.pose.xy,-a)-q;
  let lightZ=lamp.z-z-section.x*rise;
  let elevation=atan2(lightZ,max(.001,length(lightXY)));
  let halfAngle=atan2(100.0,length(vec3f(lightXY,lightZ)));
  let reach=(1.0-section.x)*rise/tan(max(.04,elevation-halfAngle));
  if(reach>.001 && length(delta)<radius*${E.at(-1)[0].toFixed(5)}+reach){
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
`,capShade:"  if(r.cut.w>0.0){occlusion*=1.0-.27*keyShade(world,ray,travel);}",hardware:` if(k==5.0){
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
`,reflections:` var glint=0.0;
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
`,bind({element:e,inputs:r,signal:i,requestDraw:a},{form:t,centre:n,pitch:o,mount:h,parameters:c}){const s=r.pointer.subscribe(a);i.addEventListener("abort",s,{once:!0});const p=t[0]===9?e.closest("label").querySelector("input"):null,u=e.matches(".key")?e:null,y=u||t[0]===1||t[0]===8;if(y)for(const b of["transitionrun","transitionend","transitioncancel","keydown","keyup","pointerdown","pointerup"])e.addEventListener(b,a,{signal:i});const v=u||y&&e.closest(".bearing, .loop").querySelector("input");if(v)for(const b of["focus","blur"])v.addEventListener(b,a,{signal:i});const q=e.closest("main")??e,X=u||t[0]===7||h===2?[...q.querySelectorAll(".key")]:[],x=t[0]===5,z=x&&matchMedia("(prefers-reduced-motion: reduce)");let F=0,d=0,j=0,m=0,V=0;function G(b,g){const f=c.get(25),l=b-n[0],L=g-n[1],W=Math.abs(l)<t[1]/2&&Math.abs(L)<t[2]/2?Math.min(1,Math.max(0,(l/t[1]+.5-ie)/oe)):f,w=performance.now(),k=Math.min(45,w-d);d=w,Math.abs(W-j)>.5&&(m=F,V=1-V,F=W),j=W;const H=z.matches?0:Math.exp(-k/62);return F=W+(F-W)*H,V*=H,V<.001&&(V=0),Math.abs(W-F)<4e-4&&(F=W),(F!==W||V)&&a(),[F,m,V]}let J;return{measure(){J=q.getBoundingClientRect()},frame(){const b=u?parseFloat(getComputedStyle(u).getPropertyValue("--travel")):Number(p?.checked??!1),g=y?Number(getComputedStyle(e).getPropertyValue("--hover-fill")):0;y&&e.getAnimations().some(w=>w.playState==="running")&&a();const f=[0,0];X.forEach((w,k)=>{const H=w===u?b:parseFloat(getComputedStyle(w).getPropertyValue("--travel"));f[k>>2]+=Math.round(H*4)*2**(6*(k%4))});const l=r.pointer.getSnapshot();if(!J||!l.position||!l.inside||!l.visible||!l.focused)return[-230,-350,...x?G(1/0,1/0):[b,...f],g];const L=912.4/Math.max(1,J.width);let Y=(l.position.x-J.left-J.width/2)*L,W=(l.position.y-J.top-J.height/2)*L/Math.cos(o);if(o){const w=8*Math.PI/180;[Y,W]=[Y*Math.cos(w)-W*Math.sin(w),Y*Math.sin(w)+W*Math.cos(w)]}return[44+Y,W,...x?G(44+Y,W):[b,...f],g]}}}};function ot({slider:e,onPosition:r,readout:i,loop:a,record:t,onWave:n,onSelect:o}){let h,c,s,p,u,y=!1,v=0,q=0,Z=2,X=0;const x=new Map,z=new Map,F=()=>h??=new AudioContext;function d(){if(!x.has(Z)){const l=new Float32Array(144e3);let L=Z,Y=0;for(let W=0;W<l.length;W++){L=Math.imul(1664525,L)+1013904223>>>0;const w=W/24e3,k=L/2147483648-1;Y=.956*Y+.044*k;const H=w/6,$=(Z-2)*.012,S=(C,I)=>Math.exp(-(((H-C-$)/I)**2)),U=.025+.4*S(.16,.09)+.27*S(.32,.05)+.49*S(.58,.09)+.2*S(.79,.1);l[W]=U*(Y*2+.2*Math.sin(2*Math.PI*(82+Z*13)*w))}x.set(Z,{samples:l,rate:24e3})}return x.get(Z)}function j(f,l=f*d().samples.length/d().rate){v=f,e.value=String(f*360),r(f,l),e.setAttribute("aria-valuetext",Math.round(l*10)/10+" seconds")}function m(f,l={}){c?.port.postMessage({type:f,version:++q,...l})}function V(){c&&(m("stop"),c.port.onmessage=null,c.port.close(),c.disconnect(),c=null)}function G(){X++,y=!1,V(),s&&(s.stop(),s=null,t.setAttribute("aria-pressed","false"),e.disabled=!1),j(0)}async function J(){if(s)return;const f=++X;V();const l=F();if(await Promise.all([l.resume(),z.get(Z),u??=l.audioWorklet.addModule(new URL(""+new URL("disc-audio-DxtUIlBb.js",import.meta.url).href,import.meta.url))]),f!==X)return;const L=d();v===1&&!y&&j(0),q=0;const Y=c=new AudioWorkletNode(l,"atelier-disc",{numberOfInputs:0,outputChannelCount:[1],processorOptions:{...L,position:v,loop:a.checked,held:y}});Y.port.onmessage=({data:W})=>{c!==Y||W.version!==q||(W.ended?(V(),y||j(1)):y||j(W.position))},Y.connect(l.destination)}const b=new Map;async function g(){if(s){G();return}G();const f=++X,l=Z,L=F();let Y;try{if(await Promise.all([L.resume(),p??=L.audioWorklet.addModule(new URL(""+new URL("mic-audio-DWPpJ07_.js",import.meta.url).href,import.meta.url))]),f!==X)return;if(Y=await navigator.mediaDevices.getUserMedia({audio:!0}),f!==X){Y.getTracks().forEach(K=>K.stop());return}const W=L.createMediaStreamSource(Y),w=new AudioWorkletNode(L,"atelier-mic",{channelCount:1,channelCountMode:"explicit",outputChannelCount:[1]}),k=L.sampleRate,H=k*6,$=[],S=new Float32Array(T).fill(-1);let U=0,C=0,I=1e-4,fe;const pe=new Promise(K=>{fe=K}),me=s={stop(){z.set(l,pe),W.disconnect(),Y.getTracks().forEach(K=>K.stop()),w.port.postMessage("stop")}};b.set(l,f),w.port.onmessage=({data:{samples:K,end:ze}})=>{if(K.length&&$.push(K),me===s){for(let P=0;P<K.length;P++){const D=U+P;D-C>=H&&(C+=H,S.fill(-1),I=1e-4);const R=Math.floor((D-C)*T/H);S[R]=Math.max(S[R],Math.abs(K[P])),I=Math.max(I,S[R])}n(S.map(P=>P<0?-1:P/I)),j((U+K.length-C)/H,(U+K.length)/k)}if(U+=K.length,!!ze&&(w.disconnect(),w.port.close(),fe(),z.get(l)===pe&&z.delete(l),b.get(l)===f)){if(U){const P=new Float32Array(U);let D=0;for(const R of $)P.set(R,D),D+=R.length;x.set(l,{samples:P,rate:k})}Z===l&&!s&&(i.textContent="TAKE 0"+l,n(he(d().samples)))}},Y.getAudioTracks()[0].addEventListener("ended",()=>{s===me&&G()},{once:!0}),W.connect(w),w.connect(L.destination),e.disabled=!0,t.setAttribute("aria-pressed","true"),i.textContent="REC 0"+l,n(S.slice()),j(0,0)}catch{Y?.getTracks().forEach(W=>W.stop()),f===X&&(i.textContent="MIC OFF")}}return e.oninput=()=>{const f=Number(e.value)/360;j(f),m("seek",{position:f})},{hold(){y=!0,m("hold",{position:v})},turn(f){const l=f/360,L=v+l,Y=a.checked?L-Math.floor(L):Math.max(0,Math.min(1,L));m("drag",{delta:a.checked?l:Y-v}),j(Y)},release(){y&&(y=!1,m("release"))},setLoop(f){m("loop",{enabled:f})},play:J,stop:G,capture:g,select(f){G(),Z=f,i.textContent="TAKE 0"+f,o(f),n(he(d().samples))},dispose(){G(),h?.close()}}}const N=e=>document.querySelector(e);new URLSearchParams(location.search).get("view")==="shoulder"&&(document.documentElement.dataset.view="shoulder");const ce=Me(),ue=[],Ve=new AbortController,je={capture:!0,signal:Ve.signal};window.addEventListener("keydown",e=>{e.key==="Tab"&&document.documentElement.setAttribute("data-tab-focus","")},je);window.addEventListener("pointerdown",()=>{document.documentElement.removeAttribute("data-tab-focus")},je);ue.push(()=>Ve.abort());const _=(parseFloat(getComputedStyle(N(".housing")).getPropertyValue("--pitch"))||0)*Math.PI/180;function B(e,r,i,a,t,n,o){return ee(e,We,{form:[r,i,a,t],centre:[n,o],pitch:_})}function ee(e,r,i){i={...i,scene:it};const a=Ie(ce,{material:r,props:i});return ue.push(a.bind(e)),t=>a.update({...i,...t})}B(N(".cast"),6,912.4,408,0,44,0);B(N(".well-floor"),7,404,282,14,218.2,51);B(N(".track"),9,59,33,14,460.2,-56);B(N(".thumb"),8,32,30,12,460.2,-56);const lt=ee(N(".deck .plate-face"),Ze(rt),{centre:[-208.2,0],pitch:_,mount:1}),st=ee(N(".panel .plate-face"),Ze(nt),{centre:[252.2,0],pitch:_,mount:2});Ae(e=>{lt({grain:e}),st({grain:e})});const de=N(".display");de.style.setProperty("--wave-start",ie*100+"%");de.style.setProperty("--wave-width",oe*100+"%");document.querySelector(".housing").style.setProperty("--orange",ye);const qe=B(de,5,404,90,14,218.2,-147),Ye=N(".rotor"),ct=B(Ye,1,386.8,386.8,193.4,-208.2,0),we=[...document.querySelectorAll(".key")],Fe=we.slice(0,4);we.forEach((e,r)=>{const{shape:i,centre:a}=ne[r];ee(e,Ee(i),{centre:a,pitch:_,keyShadow:!0})});const Le=N(".wave"),ut=Array.from({length:T},()=>Le.appendChild(document.createElement("i"))),O=N(".loop input"),ae=N(".bearing input"),M=ot({slider:ae,readout:N("#take"),record:N(".rec"),loop:O,onPosition(e,r){const i=e*360;Ye.style.setProperty("--turn",i+"deg"),ct({angle:i*Math.PI/180}),qe({position:e}),Le.style.setProperty("--position",100*e+"%"),N("#elapsed").textContent=Math.floor(r/60)+":"+(r%60).toFixed(1).padStart(4,"0")},onSelect(e){Fe.forEach((r,i)=>r.setAttribute("aria-pressed",String(i+1===e)))},onWave(e){qe({samples:e}),ut.forEach((r,i)=>{r.style.height=(e[i]<0?0:4+e[i]*90)+"%"})}});ue.push(Ge(ae.parentElement,ae,M));Fe.forEach((e,r)=>e.onclick=()=>M.select(r+1));N(".rec").onclick=M.capture;N("[aria-label=Play]").onclick=M.play;N("[aria-label=Stop]").onclick=M.stop;O.onchange=()=>{M.setLoop(O.checked),ce.requestDraw()};let A=null,Q=!1;O.onpointerdown=e=>{A=e.clientX,Q=!1,O.setPointerCapture(e.pointerId)};O.onpointerup=e=>{if(A!==null&&Math.abs(e.clientX-A)>4){const r=O.getBoundingClientRect();O.checked=e.clientX>r.x+r.width/2,O.dispatchEvent(new Event("change")),Q=!0}A=null};O.onpointercancel=()=>{A=null,Q=!1};O.onclick=e=>{Q&&(e.preventDefault(),Q=!1)};M.select(2);ce.start();
