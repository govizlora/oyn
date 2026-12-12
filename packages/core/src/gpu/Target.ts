import type { StaticData } from '../types/material.js';

export type Target = {
  context: GPUCanvasContext;
  frame: GPUBuffer;
  parameters: GPUBuffer;
  bind: GPUBindGroup;
  pipelines: GPURenderPipeline[];
  shader: string;
  passes: readonly string[];
  data?: StaticData;
  uploadedLayout?: Float32Array<ArrayBuffer>;
};
