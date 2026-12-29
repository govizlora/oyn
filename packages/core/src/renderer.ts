/// <reference types="@webgpu/types" />
import { flush } from "./createParameters.ts";
import type { MaterialInstance, StaticData } from "./types/material.ts";
import type { Target } from "./gpu/Target.ts";
import { createLayouts } from "./gpu/createLayouts.ts";
import { createPipelineCache } from "./gpu/createPipelineCache.ts";
import { createStaticResources } from "./gpu/createStaticResources.ts";

export type { Target } from "./gpu/Target.ts";
export class WebGPUUnavailable extends Error {}
export type Renderer = Awaited<ReturnType<typeof createRenderer>>;

/** One WebGPU device per engine; acquisition and execution share its failure path. */
export async function createRenderer(
  fail: (error: unknown) => void,
  requestHDR = false,
) {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw new WebGPUUnavailable();
  const device = await adapter.requestDevice({
    requiredLimits: {
      maxTextureDimension2D: adapter.limits.maxTextureDimension2D,
    },
  });
  let disposed = false;
  device.lost.then((info) => {
    if (!disposed) fail(Error(`Surface GPU device lost: ${info.message}`));
  });
  device.addEventListener("uncapturederror", (event) => {
    if (!disposed) fail(event.error);
  });
  // Check the negotiated mode: older browsers silently ignore toneMapping.
  let hdr = false;
  if (requestHDR) {
    const probe = document.createElement("canvas").getContext("webgpu");
    if (probe?.getConfiguration) {
      probe.configure({
        device,
        format: "rgba16float",
        toneMapping: { mode: "extended" },
      });
      hdr = probe.getConfiguration()?.toneMapping?.mode === "extended";
      probe.unconfigure();
    }
  }
  const format = hdr ? "rgba16float" : navigator.gpu.getPreferredCanvasFormat();
  const layouts = createLayouts(device);
  const { layout, dataLayout } = layouts;
  const { retain, drop } = createStaticResources(device);
  function binding(frame: GPUBuffer, parameters: GPUBuffer, data?: StaticData) {
    const entries: GPUBindGroupEntry[] = [
      { binding: 0, resource: { buffer: frame } },
      { binding: 1, resource: { buffer: parameters } },
    ];
    if (data) entries.push({ binding: 2, resource: { buffer: retain(data) } });
    return device.createBindGroup({
      layout: data ? dataLayout : layout,
      entries,
    });
  }
  const cache = createPipelineCache(device, format, layouts);
  const targets = new Set<Target>();
  function uniform(size: number) {
    if (size > device.limits.maxUniformBufferBindingSize)
      throw Error("MaterialInstance parameter block exceeds GPU limit.");
    return device.createBuffer({
      size,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
  }
  function createTarget(
    canvas: HTMLCanvasElement,
    material: MaterialInstance,
    layoutBytes: number,
  ): Target {
    const context = canvas.getContext("webgpu");
    if (!context) throw Error("Surface WebGPU canvas unavailable.");
    const programs = cache.get(material);
    const frame = uniform(layoutBytes),
      parameters = uniform(material.parameters.length * 4);
    const bind = binding(frame, parameters, material.data);
    const target = {
      context,
      frame,
      parameters,
      bind,
      pipelines: programs,
      shader: material.shader,
      passes: material.passes,
      data: material.data,
    };
    targets.add(target);
    context.configure({
      device,
      format,
      alphaMode: "premultiplied",
      ...(hdr && { toneMapping: { mode: "extended" as const } }),
    });
    return target;
  }
  function release(target: Target) {
    drop(target.data);
    target.context.unconfigure();
    target.frame.destroy();
    target.parameters.destroy();
    targets.delete(target);
  }
  function draw(
    items: {
      target: Target;
      material: MaterialInstance;
      layout: Float32Array<ArrayBuffer>;
      repaint: boolean;
    }[],
  ) {
    if (!items.length || disposed) return;
    let encoder: GPUCommandEncoder | undefined;
    for (const { target, material, layout, repaint } of items) {
      let changed = repaint;
      if (
        target.shader !== material.shader ||
        target.passes !== material.passes ||
        !!target.data !== !!material.data
      ) {
        changed = true;
        target.pipelines = cache.get(material);
        target.shader = material.shader;
        target.passes = material.passes;
      }
      if (target.data !== material.data) {
        changed = true;
        const bind = binding(target.frame, target.parameters, material.data);
        drop(target.data);
        target.data = material.data;
        target.bind = bind;
      }
      const range = material.parameters[flush](!target.uploadedLayout);
      if (range) {
        device.queue.writeBuffer(target.parameters, range.byteOffset, range);
        changed = true;
      }
      if (target.uploadedLayout !== layout) {
        device.queue.writeBuffer(target.frame, 0, layout);
        target.uploadedLayout = layout;
        changed = true;
      }
      if (!changed) continue;
      encoder ??= device.createCommandEncoder();
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: target.context.getCurrentTexture().createView(),
            loadOp: "clear",
            storeOp: "store",
            clearValue: [0, 0, 0, 0],
          },
        ],
      });
      pass.setBindGroup(0, target.bind);
      for (const pipeline of target.pipelines) {
        pass.setPipeline(pipeline);
        pass.draw(6);
      }
      pass.end();
    }
    if (encoder) device.queue.submit([encoder.finish()]);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    targets.forEach(release);
    cache.clear();
    device.destroy();
  }
  return {
    createTarget,
    release,
    draw,
    dispose,
    hdr,
    limit: device.limits.maxTextureDimension2D,
  };
}
