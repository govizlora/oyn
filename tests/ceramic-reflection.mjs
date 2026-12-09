import { PNG } from "pngjs";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { createCeramicMaterial } from "../packages/materials/dist/ceramic/index.js";
import {
  insetSurfaceWGSL,
} from "../packages/materials/dist/ceramic/inset.js";
import { ceramicBevelWGSL } from "../packages/materials/dist/ceramic/effects/ceramic-geometry.js";
import { geometryWGSL } from "../packages/materials/dist/ceramic/effects/geometry.js";
import { ceramicLightingWGSL } from "../packages/materials/dist/ceramic/effects/ceramic-lighting.js";

// Coverage cannot amplify or saturate radiance. Test the production function,
// including deliberately overbright lobes and fully/subpixel-covered edges.
const cases = [0, 1, 100].flatMap((pointerGlowStrength) =>
  [0, 0.01, 0.25, 0.5, 1].map((mask) => ({
    mask,
    values: Array.from(
      createCeramicMaterial({
        shadowStrength: 0, contactShadowStrength: 0, pointerGlow: true,
        pointerGlowStrength,
      }).parameters.snapshot(),
    ),
  })),
);
// Check the peak, the early falloff and the level floor at multiple depths.
const profileCases = [0.01, 1, 4, 8, 15, 64].flatMap(depth =>
  [0, 0.05, 4, 8, 11.9].flatMap(value => {
    const width = Math.fround(value);
    const samples = [[-1, 0, 0], [width + 1, depth, 0], [width, width ? depth : 0, 0]];
    if (width > 0) {
      for (const t of [0, 0.02, 0.2, 0.5, 0.9]) {
        const u = Math.sqrt(t);
        const v = 1 - u;
        samples.push([width * t, depth * (1 - v ** 3), Math.atan2(3 * depth * v ** 2, 2 * width * u)]);
      }
    }
    return samples.flatMap(([distance, drop, angle]) =>
      [[true, drop], [false, angle]].map(([height, expected]) =>
        ({depth, width, distance, height, expected})));
  })
);
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + "tests/fixtures/surface.html");
  const actual = await page.evaluate(
    async ({ functions, cases, profileCases }) => {
      const device = await (
        await navigator.gpu.requestAdapter()
      ).requestDevice();
      device.pushErrorScope("validation");
      const calls =
        cases
          .map((c, i) => {
            const vectors = Array.from(
              { length: c.values.length / 4 },
              (_, j) => `vec4f(${c.values.slice(j * 4, j * 4 + 4).join(",")})`,
            );
            return `{ var m=CeramicOptics(${vectors.join(",")}); m.colorMode.w=1; result[${i}]=${c.mask}*filteredCeramicGlaze(m,vec3f(0,0,1),ceramicLamps(m,vec2f(0)),0,vec4f(0),0).a; }`;
          })
          .join("\n") +
        profileCases
          .map(
            (c, i) =>
              `{ let profile=insetProfile(${c.distance},${c.width},${c.depth}); result[${cases.length + i}]=${c.height ? "profile.x" : "atan2(profile.y,profile.z)"}; }`,
          )
          .join("\n");
      const lightingStart = cases.length + profileCases.length;
      const module = device.createShaderModule({
        code: `struct TestFrame { hdr:f32, geometry:vec4f }
      var<private> frame:TestFrame;
      ${functions}
      @group(0) @binding(0) var<storage,read_write> result:array<f32>;
      @compute @workgroup_size(1) fn main(){${calls}
        var optics:CeramicOptics;
        optics.colorMode.w=1;
        optics.floating.w=2.0f;
        optics.shape.z=3.0f;
        optics.reflection=vec4f(24,1,0,0);
        optics.gradient.y=224.0f;
        optics.gradient.z=30.4f;
        let normal=vec3f(0,0,1);
        let peak=filteredCeramicGlaze(optics,normal,ceramicLamps(optics,vec2f(0)),1,vec4f(0),0);
        result[${lightingStart}]=peak.r;
        result[${lightingStart + 1}]=peak.a;
        result[${lightingStart + 2}]=filteredCeramicGlaze(optics,normal,ceramicLamps(optics,vec2f(0)),0,vec4f(0),0).r;
        result[${lightingStart + 3}]=glazeFresnel(1,transmittedCosine(1));
        result[${lightingStart + 4}]=glazeFresnel(0,transmittedCosine(0));
        optics.colorMode=vec4f(1,0,0,1);
        let highlight=filteredCeramicGlaze(optics,normal,ceramicLamps(optics,vec2f(0)),1,vec4f(0),0);
        result[${lightingStart + 5}]=highlight.r-highlight.g;
        optics.gradient.z=3.8f;
        optics.gradient.y=28.0f;
        let offset=vec2f(25,0);
        let diffuseLamp=filteredCeramicGlaze(optics,normal,ceramicLamps(optics,offset),0,vec4f(0),0).r;
        optics.gradient.y=0.0f;
        result[${lightingStart + 6}]=diffuseLamp-filteredCeramicGlaze(optics,normal,ceramicLamps(optics,offset),0,vec4f(0),0).r;

        optics.floating.x=2.0f;
        optics.gradient.x=168.0f;
        optics.gradient.y=28.0f;
        let shoulder=normalize(vec3f(1,0,1));
        optics.colorMode.w=0;
        let fromRight=filteredCeramicGlaze(optics,shoulder,ceramicLamps(optics,offset),0,vec4f(0),0);
        let fromLeft=filteredCeramicGlaze(optics,shoulder,ceramicLamps(optics,-offset),0,vec4f(0),0);
        result[${lightingStart + 7}]=fromRight.r-fromLeft.r;
        optics.colorMode.w=1;
        let du=0.001f;
        let start=ceramicShoulder(0);
        let next=ceramicShoulder(du);
        let mid=ceramicShoulder(0.5f*du);
        result[${lightingStart + 8}]=(4.0f*mid.x/mid.y-next.x/next.y-3.0f*start.x/start.y)/du;
        result[${lightingStart + 9}]=normalize(ceramicShoulder(1)).x;
        let farLamp=ceramicLamps(optics,vec2f(400,0));
        let centerLamp=ceramicLamps(optics,vec2f(0));
        let farWide=filteredCeramicGlaze(optics,shoulder,farLamp,1,vec4f(0),0).r;
        let centerWide=filteredCeramicGlaze(optics,normal,centerLamp,1,vec4f(0),0).r;
        optics.gradient.x=56.0f;
        result[${lightingStart + 10}]=farWide-filteredCeramicGlaze(optics,shoulder,farLamp,1,vec4f(0),0).r;
        result[${lightingStart + 11}]=centerWide-filteredCeramicGlaze(optics,normal,centerLamp,1,vec4f(0),0).r;
        optics.floating.w=0.0f;
        optics.reflection.y=2.0f;
        let roomOnly=filteredCeramicGlaze(optics,shoulder,centerLamp,1,vec4f(0),0);
        result[${lightingStart + 12}]=roomOnly.r;
        optics.reflection.y=0.0f;
        result[${lightingStart + 13}]=filteredCeramicGlaze(optics,shoulder,centerLamp,1,vec4f(0),0).r;
        optics.floating.w=2.0f;
        let glint=filteredCeramicGlaze(optics,normal,centerLamp,1,vec4f(0),0);
        result[${lightingStart + 14}]=glint.r;
        optics.shape.y=6.0f;
        optics.shape.w=1.0f;
        optics.gradient=vec4f(0);
        optics.colorMode=vec4f(0,0,0,1);
        let face=CeramicGeometry(normalize(vec3f(0.02f,0,1)),1,vec2f(0),0,vec2f(0.65,0),vec2f(0));
        let lit=lightCeramic(optics,face,offset).r;
        result[${lightingStart + 15}]=lit-lightCeramic(optics,face,-offset).r;
        result[${lightingStart + 16}]=lightCeramic(optics,face,40.0f*offset).r;
        optics.shape.w=0.0f;
        result[${lightingStart + 19}]=lightCeramic(optics,face,offset).r;
        optics.shape.w=2.0f;
        result[${lightingStart + 20}]=lightCeramic(optics,face,offset).r-2.0f*lit;
        optics.floating.w=0.0f;
        result[${lightingStart + 17}]=lightCeramic(optics,face,offset).r;
        optics.colorMode=vec4f(0.94f,0.94f,0.94f,1);
        var center=face;
        center.normal=normal;
        center.bodyTilt=vec2f(0);
        let unlitCenter=lightCeramic(optics,center,offset).r;
        optics.floating.w=2.0f;
        result[${lightingStart + 18}]=lightCeramic(optics,center,40.0f*offset).r-unlitCenter;
        optics.shape.w=0.0f;
        optics.gradient.z=4.0f;
        optics.colorMode=vec4f(0,0,0,1);
        result[${lightingStart + 21}]=lightCeramic(optics,center,vec2f(0)).r;
        optics.reflection.y=1.0f;
        optics.floating.w=0.0f;
        var rim=face;
        rim.normal=shoulder;
        result[${lightingStart + 22}]=lightCeramic(optics,rim,offset).r;
        optics.reflection.y=0.0f;
        optics.floating.w=1.0f;
        optics.gradient.w=0.15f;
        for(var emitter=0u;emitter<2u;emitter++){
          optics.colorMode.w=1.0f;
          optics.gradient.y=select(0.0f,32.0f,emitter==1u);
          optics.gradient.z=select(0.0f,4.0f,emitter==0u);
          frame.geometry.w=0.0f;
          let outside=filteredCeramicGlaze(optics,normal,centerLamp,1,vec4f(0),0).r;
          frame.geometry.w=1.0f;
          let inside=filteredCeramicGlaze(optics,normal,centerLamp,1,vec4f(0),0).r;
          result[${lightingStart + 23}u+emitter]=inside/outside;
          optics.colorMode.w=0.0f;
          result[${lightingStart + 25}u+emitter]=filteredCeramicGlaze(optics,normal,centerLamp,1,vec4f(0),0).r;
          frame.geometry.w=0;
          result[${lightingStart + 27}u+emitter]=filteredCeramicGlaze(optics,normal,centerLamp,1,vec4f(0),0).r;
        }
      }`,
      });
      const pipeline = device.createComputePipeline({
        layout: "auto",
        compute: { module, entryPoint: "main" },
      });
      const size = (lightingStart + 29) * 4;
      const output = device.createBuffer({
        size,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
      });
      const read = device.createBuffer({
        size,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      });
      const bind = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: output } }],
      });
      const encoder = device.createCommandEncoder();
      const pass = encoder.beginComputePass();
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bind);
      pass.dispatchWorkgroups(1);
      pass.end();
      encoder.copyBufferToBuffer(output, 0, read, 0, size);
      device.queue.submit([encoder.finish()]);
      const error = await device.popErrorScope();
      if (error) throw Error(error.message);
      await read.mapAsync(GPUMapMode.READ);
      const values = [...new Float32Array(read.getMappedRange())];
      read.unmap();
      device.destroy();
      return values;
    },
    {
      functions:
        geometryWGSL + ceramicBevelWGSL +
        ceramicLightingWGSL +
        insetSurfaceWGSL.split("fn insetCeramic")[0],
      cases,
      profileCases,
    },
  );
  assert.deepEqual(actual.splice(-4), [0, 0, 0, 0], "Transparent surfaces suppress the key core and halo inside and outside hover");
  for (const ratio of actual.splice(-2))
    assert.ok(Math.abs(ratio - 0.15) < 1e-6, "The core and halo each retain 15% radiance on hover");
  assert.ok(actual.pop() > 0, "Zero contrast preserves room reflections on the shoulder");
  assert.ok(actual.pop() > 0, "Zero contrast preserves the key glint");
  assert.ok(Math.abs(actual.pop()) < 1e-6, "Double contrast doubles the isolated face fill");
  assert.equal(actual.pop(), 0, "Zero contrast switches off face fill with the pointer light on");
  assert.equal(actual.pop(), 0, "Directional fill preserves the center pigment on distant bright cards");
  assert.equal(actual.pop(), 0, "Black ceramic body is dark with the key off");
  assert.ok(actual.pop() > 0.005, "The distant key still models the black face with specular emitters isolated");
  assert.ok(actual.pop() > 0.0001, "Tilting the face toward the key increases body light at equal distance");
  assert.ok(actual.pop() > 0, "The pointer highlight survives with room light off");
  assert.equal(actual.pop(), 0, "Room light can be extinguished independently");
  assert.ok(actual.pop() > 0, "Room light reaches the shoulder with both pointer lights off");
  assert.equal(actual.pop(), 0, "Widening the side diffuser preserves the on-axis HDR core");
  assert.ok(actual.pop() > 0.05, "Widening the side diffuser lights a shoulder 400 pixels away");
  assert.equal(actual.pop(), 1, "The silhouette normal points horizontally outward");
  assert.ok(Math.abs(actual.pop()) < 0.00001, "The shoulder adds zero curvature at its inner join");
  assert.ok(actual.pop() > 0.25, "The low diffuser follows the pointer around the shoulder");
  assert.ok(actual.pop() > 0.05, "The diffuser illuminates the face outside the core");
  assert.ok(actual.at(-6) > 1.9 && actual.at(-6) < 2);
  assert.deepEqual(actual.slice(-5, -3), [1, 1], "Emitter brightness reaches HDR while coverage and SDR stop at white");
  assert.ok(Math.abs(actual.at(-3) - 0.04) < 1e-6 && actual.at(-2) === 1, "Dielectric reflectance at normal and grazing incidence");
  assert.equal(actual.at(-1), 0, "Red pigment preserves the neutral color of the glaze highlight");
  cases.forEach((c, i) => {
    const full = actual[Math.floor(i / 5) * 5 + 4];
    assert.ok(
      Math.abs(actual[i] - full * c.mask) < 1e-6,
      `Reflection coverage must remain linear: ${JSON.stringify(c)}`,
    );
    assert.ok(actual[i] <= c.mask + 1e-6);
  });
  profileCases.forEach(({expected, depth, distance}, i) => {
    assert.ok(Math.abs(actual[cases.length + i] - expected) < 0.001 + Math.abs(expected) * 0.00005,
      `Inset profile at depth ${depth}, distance ${distance}: ${actual[cases.length + i]} vs ${expected}`);
  });
  // Sample the real surface pass with the light on the face and just beyond
  // the right edge. A wider emitter must broaden both images of that light.
  const captures = await page.evaluate(async () => {
    const { createEngine } = await import("/packages/core/src/engine.ts");
    const { createCeramicMaterial } = await import("/packages/materials/dist/ceramic/index.js");
    const engine = createEngine();
    const hosts = [];
    for (const elevation of [8, 0, -3]) {
      for (const pointerGlowRadius of [12, 24]) {
        for (const [x, y, pointerGlow] of [[48.5, 24.5, true], [99.5, 24.5, true], [84.5, 58.5, true], [48.5, 24.5]]) {
          const host = document.createElement("div");
          host.style.cssText = "width:96px;height:48px;border-radius:10px";
          if (pointerGlow) host.style.setProperty("--oyn-surface-color", "rgb(0 0 0 / 0.01)");
          document.body.append(host);
          const rect = host.getBoundingClientRect();
          const material = createCeramicMaterial({
            elevation, rim: 6, pointerGlow, pointerGlowStrength: 0.84, pointerGlowRadius, shadowStrength: 0, contactShadowStrength: 0, darkFrost: 0,
            light: { source: "fixed", position: { x: rect.left + x, y: rect.top + y } },
          });
          engine.entries.set(host, { element: host, material });
          hosts.push(host);
        }
      }
    }
    const idle = document.createElement("div");
    idle.style.cssText = "width:96px;height:48px;border-radius:10px";
    idle.style.setProperty("--oyn-surface-color", "#000");
    document.body.append(idle);
    engine.entries.set(idle, { element: idle, material: createCeramicMaterial({
      elevation: 8, rim: 7, darkFrost: 0,
    }) });
    hosts.push(idle);
    const fill = idle.cloneNode(false);
    fill.style.setProperty("--oyn-surface-color", "#f0f0f0");
    document.body.append(fill);
    const rect = fill.getBoundingClientRect();
    engine.entries.set(fill, { element: fill, material: createCeramicMaterial({
      elevation: 8, rim: 6, pointerGlow: true,
      coreRadius: 0, mainDiffuserRadius: 0, sideDiffuserRadius: 0, roomLightStrength: 0,
      light: { source: "fixed", position: { x: rect.left - 600, y: rect.top + 24 } },
    }) });
    hosts.push(fill);
    engine.start();
    for (let i = 0; i < 180 && !hosts.every(h => h.hasAttribute("data-oyn-active")); i++)
      await new Promise(requestAnimationFrame);
    return hosts.map(host => {
      const canvas = host.querySelector("canvas");
      if (!canvas) throw Error("Missing Ceramic reflection capture");
      return { png: canvas.toDataURL(), pad: -parseFloat(canvas.style.left) };
    });
  });
  const unlit = PNG.sync.read(Buffer.from(captures[3].png.split(",")[1], "base64"));
  assert.ok(unlit.data.every(channel => channel === 0),
    "Switching off the lamp removes the glint across the entire raised surface, including the bevel");
  const corner = captures[2];
  const cornerImage = PNG.sync.read(Buffer.from(corner.png.split(",")[1], "base64"));
  const brightColumns = [];
  for (let x = 68; x < 96; x++) {
    for (let y = 41; y < 48; y++) {
      const index = ((corner.pad + y) * cornerImage.width + corner.pad + x) * 4;
      if (cornerImage.data[index + 3] > 115) {
        brightColumns.push(x);
        break;
      }
    }
  }
  assert.ok(brightColumns.length >= 7, `Approaching the corner lights a visible arc across ${brightColumns.length} columns`);
  const centerRow = ({ png, pad }) => {
    const image = PNG.sync.read(Buffer.from(png.split(",")[1], "base64"));
    return Array.from({length: 96}, (_, x) => image.data[((pad + 24) * image.width + pad + x) * 4 + 3]);
  };
  const fillCapture = captures.pop();
  const fillImage = PNG.sync.read(Buffer.from(fillCapture.png.split(",")[1], "base64"));
  // Walk across the top shoulder into the face with a grazing light from the left.
  const shoulderLevels = Array.from({ length: 8 }, (_, i) =>
    fillImage.data[4 * ((fillCapture.pad + 3 + i) * fillImage.width + fillCapture.pad + 78)]);
  assert.ok(Math.max(...shoulderLevels) - Math.min(...shoulderLevels) <= 2,
    `Broad fill stays smooth across the inner shoulder: ${shoulderLevels}`);
  const idleCapture = captures.pop();
  const idleImage = PNG.sync.read(Buffer.from(idleCapture.png.split(",")[1], "base64"));
  const idleRow = Array.from({length: 96}, (_, x) =>
    idleImage.data[((idleCapture.pad + 24) * idleImage.width + idleCapture.pad + x) * 4]);
  assert.ok(Math.min(Math.max(...idleRow.slice(1, 7)), Math.max(...idleRow.slice(89, 95))) > idleRow[48] + 4,
    "Both shoulders of black ceramic reflect the room with the pointer lamp off");
  const rows = captures.filter((_, i) => i % 4 < 2).map(centerRow);
  for (const capture of captures.filter((_, i) => i % 4 === 3)) {
    const row = centerRow(capture);
    assert.ok(row[48] === 0 && row[70] === 0, "The unlit clear floor stays transparent");
  }
  const brightWidth = row => row.filter(a => a > 110).length;
  assert.ok(brightWidth(rows[2]) > brightWidth(rows[0]), "Core widens on the face");
  assert.ok(rows[3][92] >= rows[1][92], "Wider source covers at least as much of the bevel");
  for (const i of [0, 4, 8]) {
    assert.ok(rows[i][48] > 180 && rows[i][60] > 20, "Bright core and broad halo at every elevation");
  }
  assert.ok(Math.max(...rows[1].slice(85)) > Math.max(...rows[0].slice(85)) + 40, "Glint leaves the rim when the light moves inward");
  // Compare identical recesses under mirrored lamps, including a fully disabled lamp.
  const floors = await page.evaluate(async () => {
    const {createEngine} = await import("/packages/core/src/engine.ts");
    const {createCeramicMaterial} = await import("/packages/materials/dist/ceramic/index.js");
    const engine = createEngine();
    const hosts = [];
    for (const [brightness, emittersOn] of [[0, true], [2, true], [2, false]]) {
      for (const x of [-20, 116]) {
        const host = document.createElement("div");
        host.style.cssText = "width:96px;height:48px;border-radius:10px";
        document.body.append(host);
        host.style.setProperty("--oyn-surface-color", "#ddd");
        const r = host.getBoundingClientRect();
        const material = createCeramicMaterial({elevation: -24, faceContrast: 2,
          pointerGlow: true, pointerGlowStrength: brightness,
          lightZ: 24, coreRadius: emittersOn ? 4 : 0, mainDiffuserRadius: emittersOn ? 36 : 0,
          sideDiffuserRadius: emittersOn ? 128 : 0,
          light: {source: "fixed", position: {x: r.left+x, y: r.top+24}}});
        engine.entries.set(host, {element: host, material});
        hosts.push(host);
      }
    }
    engine.start();
    try {
      for (let i=0; i<180 && !hosts.every(h=>h.hasAttribute("data-oyn-active")); i++)
        await new Promise(requestAnimationFrame);
      return hosts.map(h => {
        const c=h.querySelector("canvas");
        return {png:c.toDataURL(), pad:-parseFloat(c.style.left)};
      });
    } finally {engine.stop(); hosts.forEach(h=>h.remove());}
  });
  const floorLevels = floors.map(({png,pad}) => {
    const image=PNG.sync.read(Buffer.from(png.split(",")[1], "base64"));
    return [14,81].map(x=>image.data[4*((pad+24)*image.width+pad+x)]);
  });
  assert.equal(floors[0].png, floors[1].png, "Pointer brightness zero freezes the entire recessed surface");
  const wallSamples = floors.slice(4).map(({png,pad}) => {
    const image = PNG.sync.read(Buffer.from(png.split(",")[1], "base64"));
    return [2, 48, 93].map(x => image.data[4 * ((pad + 24) * image.width + pad + x)]);
  });
  const [left, right] = wallSamples;
  assert.ok(left[0] < right[0] && left[2] > right[2],
    `With reflections off, the inward-facing walls swap brightness: ${JSON.stringify(wallSamples)}`);
  assert.equal(left[1], right[1], "Directional fill keeps the flat floor at its pigment color");
  const [, , openLeft, openRight] = floorLevels;
  assert.ok(openLeft[0] > openLeft[1] && openRight[1] > openRight[0],
    "The floor reflects the Key light on either side");
  console.log(
    "PASS: GPU recessed sharp opening, fixed-width wall and flat floor at six depths.",
  );
  console.log(
    "PASS: 15 GPU reflection-coverage cases; subpixel coverage cannot saturate into a full highlight.",
  );
} finally {
  await browser.close();
  await server.close();
}
