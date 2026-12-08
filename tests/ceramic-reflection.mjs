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
// Compare wall depth and shadow-slice boundaries along straight sides and
// around a corner, including the square corner left after the radius runs out.
const contourCases = [0, 3.85, 11.9, 16, 19].flatMap(inset =>
  [0, Math.PI / 4, Math.PI / 2].map(angle => {
    const radius = Math.max(0, 16 - inset);
    return {
      inset,
      x: 70 - inset - radius + radius * Math.cos(angle),
      y: 36 - inset - radius + radius * Math.sin(angle),
    };
  })
);
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + "tests/fixtures/surface.html");
  const actual = await page.evaluate(
    async ({ functions, cases, profileCases, contourCases }) => {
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
            return `{ let m=CeramicOptics(${vectors.join(",")}); result[${i}]=${c.mask}*ceramicGlaze(m,vec3f(0,0,1),ceramicLamps(m,vec2f(0)),vec2f(1),0,vec4f(0)).a; }`;
          })
          .join("\n") +
        profileCases
          .map(
            (c, i) =>
              `{ let profile=insetProfile(${c.distance},${c.width},${c.depth}); result[${cases.length + i}]=${c.height ? "profile.x" : "atan2(profile.y,profile.z)"}; }`,
          )
          .join("\n") +
        contourCases.map(({ inset, x, y }, i) => `{
          let p=vec2f(${x},${y});
          let wall=roundedRect(p,vec2f(70,36),16)+${inset};
          let slice=insetRoundedRect(p,vec2f(70,36),16,${inset});
          result[${cases.length + profileCases.length + i}]=max(abs(wall),abs(slice));
        }`).join("\n");
      const lightingStart = cases.length + profileCases.length + contourCases.length;
      const module = device.createShaderModule({
        code: `struct TestFrame { hdr:f32 }
      var<private> frame:TestFrame;
      ${functions}
      @group(0) @binding(0) var<storage,read_write> result:array<f32>;
      @compute @workgroup_size(1) fn main(){${calls}
        var optics:CeramicOptics;
        optics.floating.w=2.0f;
        optics.shape.z=3.0f;
        optics.reflection=vec4f(24,1,1,0);
        optics.gradient.z=30.4f;
        let normal=vec3f(0,0,1);
        let peak=ceramicGlaze(optics,normal,ceramicLamps(optics,vec2f(0)),vec2f(1),1,vec4f(0));
        result[${lightingStart}]=peak.r;
        result[${lightingStart + 1}]=peak.a;
        result[${lightingStart + 2}]=ceramicGlaze(optics,normal,ceramicLamps(optics,vec2f(0)),vec2f(1),0,vec4f(0)).r;
        result[${lightingStart + 3}]=glazeFresnel(1,transmittedCosine(1));
        result[${lightingStart + 4}]=glazeFresnel(0,transmittedCosine(0));
        optics.colorMode=vec4f(1,0,0,1);
        let highlight=ceramicGlaze(optics,normal,ceramicLamps(optics,vec2f(0)),vec2f(1),1,vec4f(0));
        result[${lightingStart + 5}]=highlight.r-highlight.g;
        optics.gradient.z=3.8f;
        let offset=vec2f(25,0);
        let polished=ceramicGlaze(optics,normal,ceramicLamps(optics,offset),vec2f(1),1,vec4f(0)).r;
        optics.reflection.z=0.01f;
        result[${lightingStart + 6}]=ceramicGlaze(optics,normal,ceramicLamps(optics,offset),vec2f(1),1,vec4f(0)).r-polished;
        optics.reflection.z=1.0f;

        optics.floating.x=2.0f;
        optics.gradient.x=168.0f;
        let shoulder=normalize(vec3f(1,0,1));
        let fromRight=ceramicGlaze(optics,shoulder,ceramicLamps(optics,offset),vec2f(0,1),0,vec4f(0));
        let fromLeft=ceramicGlaze(optics,shoulder,ceramicLamps(optics,-offset),vec2f(0,1),0,vec4f(0));
        result[${lightingStart + 7}]=fromRight.r-fromLeft.r;
        let du=0.001f;
        let start=ceramicShoulder(0);
        let next=ceramicShoulder(du);
        let mid=ceramicShoulder(0.5f*du);
        result[${lightingStart + 8}]=(4.0f*mid.x/mid.y-next.x/next.y-3.0f*start.x/start.y)/du;
        result[${lightingStart + 9}]=normalize(ceramicShoulder(1)).x;
        let farLamp=ceramicLamps(optics,vec2f(400,0));
        let centerLamp=ceramicLamps(optics,vec2f(0));
        let farWide=ceramicGlaze(optics,shoulder,farLamp,vec2f(1),1,vec4f(0)).r;
        let centerWide=ceramicGlaze(optics,normal,centerLamp,vec2f(1),1,vec4f(0)).r;
        optics.gradient.x=56.0f;
        result[${lightingStart + 10}]=farWide-ceramicGlaze(optics,shoulder,farLamp,vec2f(1),1,vec4f(0)).r;
        result[${lightingStart + 11}]=centerWide-ceramicGlaze(optics,normal,centerLamp,vec2f(1),1,vec4f(0)).r;
        let oblique=ceramicLamps(optics,vec2f(400,64));
        optics.gradient.x=0;
        let footprint=vec2f(1,0);
        let round=ceramicGlaze(optics,shoulder,oblique,footprint,1,vec4f(0)).r;
        let flat=ceramicGlaze(optics,normal,centerLamp,footprint,1,vec4f(0)).r;
        optics.gradient.w=0.04f;
        result[${lightingStart + 12}]=ceramicGlaze(optics,shoulder,oblique,footprint,1,vec4f(0)).r-round;
        result[${lightingStart + 13}]=ceramicGlaze(optics,normal,centerLamp,footprint,1,vec4f(0)).r-flat;
        let lampsOff=vec2f(0);
        optics.reflection.y=2.0f;
        let roomOnly=ceramicGlaze(optics,shoulder,centerLamp,lampsOff,1,vec4f(0));
        result[${lightingStart + 14}]=roomOnly.r;
        optics.reflection.y=0.0f;
        result[${lightingStart + 15}]=ceramicGlaze(optics,shoulder,centerLamp,lampsOff,1,vec4f(0)).r;
        let glint=ceramicGlaze(optics,normal,centerLamp,vec2f(1),1,vec4f(0));
        result[${lightingStart + 16}]=glint.r;
      }`,
      });
      const pipeline = device.createComputePipeline({
        layout: "auto",
        compute: { module, entryPoint: "main" },
      });
      const size = (lightingStart + 17) * 4;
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
      contourCases,
    },
  );
  assert.ok(actual.pop() > 0, "The pointer highlight survives with room light off");
  assert.equal(actual.pop(), 0, "Room light can be extinguished independently");
  assert.ok(actual.pop() > 0, "Room light reaches the shoulder with both pointer lights off");
  assert.equal(actual.pop(), 0, "Along-edge spread preserves the face highlight");
  assert.ok(actual.pop() > 0, "Along-edge spread reaches farther along the shoulder");
  assert.equal(actual.pop(), 0, "Widening the side diffuser preserves the on-axis HDR core");
  assert.ok(actual.pop() > 0.05, "Widening the side diffuser lights a shoulder 400 pixels away");
  assert.equal(actual.pop(), 1, "The silhouette normal points horizontally outward");
  assert.ok(Math.abs(actual.pop()) < 0.00001, "The shoulder adds zero curvature at its inner join");
  assert.ok(actual.pop() > 0.25, "The low diffuser follows the pointer around the shoulder");
  assert.ok(actual.pop() > 0.001, "Reducing polish spreads the same emitter farther across the face");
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
  contourCases.forEach(({ inset, x, y }, i) => {
    assert.ok(actual[cases.length + profileCases.length + i] < 0.00001,
      `Wall and shadow must meet the ${inset}px inset at (${x}, ${y})`);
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
    document.body.append(idle);
    engine.entries.set(idle, { element: idle, material: createCeramicMaterial({
      color: "#000", elevation: 8, rim: 7, darkFrost: 0,
    }) });
    hosts.push(idle);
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
  const idleCapture = captures.pop();
  const idleImage = PNG.sync.read(Buffer.from(idleCapture.png.split(",")[1], "base64"));
  const idleRow = Array.from({length: 96}, (_, x) =>
    idleImage.data[((idleCapture.pad + 24) * idleImage.width + idleCapture.pad + x) * 4]);
  assert.ok(Math.min(Math.max(...idleRow.slice(1, 7)), Math.max(...idleRow.slice(89, 95))) > idleRow[48] + 4,
    "Both shoulders of black ceramic reflect the room with the pointer lamp off");
  const rows = captures.filter((_, i) => i % 4 < 2).map(centerRow);
  for (const capture of captures.filter((_, i) => i % 4 === 3)) {
    const row = centerRow(capture);
    assert.ok(row[48] < 12 && row[48] === row[70], "Default Ceramic has no core or halo above the uniform floor tint");
  }
  const brightWidth = row => row.filter(a => a > 110).length;
  assert.ok(brightWidth(rows[2]) > brightWidth(rows[0]), "Core widens on the face");
  assert.ok(rows[3][92] >= rows[1][92], "Wider source covers at least as much of the bevel");
  for (const i of [0, 4, 8]) {
    assert.ok(rows[i][48] > 180 && rows[i][56] > rows[i][60] && rows[i][60] > rows[i][72],
      `The key highlight fades away from its center at each elevation: ${[48, 56, 60, 72].map(x => rows[i][x])}`);
  }
  assert.ok(Math.max(...rows[1].slice(85)) > Math.max(...rows[0].slice(85)) + 40, "Glint leaves the rim when the light moves inward");
  // Inspect floor pixels under a mirrored off-axis lamp at two depths.
  const floors = await page.evaluate(async () => {
    const {createEngine} = await import("/packages/core/src/engine.ts");
    const {createCeramicMaterial} = await import("/packages/materials/dist/ceramic/index.js");
    const engine = createEngine();
    const hosts = [];
    for (const elevation of [-4, -24]) {
      for (const x of [-20, 116]) {
        const host = document.createElement("div");
        host.style.cssText = "width:96px;height:48px;border-radius:10px";
        document.body.append(host);
        const r = host.getBoundingClientRect();
        const material = createCeramicMaterial({elevation, color: "#ddd",
          lightZ: 24, shadowLightHeight: 480, shadowLightSize: 240,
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
  const [shallow, , deepLeft, deepRight] = floorLevels;
  assert.ok(deepLeft[0]+10 < shallow[0], "deeper walls cast farther onto the floor");
  assert.ok(deepLeft[0]+10 < deepLeft[1] && deepRight[1]+10 < deepRight[0],
    "the wall facing the lamp casts the floor shadow on either side");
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
