import type { SurfaceInputs } from "./types/input.ts";
import { createInputs } from "./createInputs.ts";
import type { Mesh } from "./types/scene.ts";
import type { SurfaceBinding } from "./types/material.ts";
import { observeDocument } from "./observeDocument.ts";
import {
  createRenderer,
  WebGPUUnavailable,
  type Renderer,
  type Target,
} from "./renderer.ts";
import { createPresentation, viewportBounds } from "./presentation.ts";

import { readSurfaceColors } from "./surfaceColors.ts";

type Entry = {
  mesh: Mesh;
  output?: {
    presentation: ReturnType<typeof createPresentation>;
    target?: Target;
    visible: boolean;
  };
  unsubscribe: () => void;
  binding?: SurfaceBinding;
  controller: AbortController;
  animations: Animation[];
};
export type Engine = ReturnType<typeof createEngine>;

/** Stable instance; browser resources belong to each start/stop cycle. */
export function createEngine() {
  const entries = new Map<HTMLElement, Mesh>();
  let running: ReturnType<typeof startEngine> | undefined;
  let failed = false;
  let stopWatchingRange: (() => void) | undefined;
  const engine = {
    entries,
    get failed() {
      return failed;
    },
    fail(error: unknown) {
      if (failed) return;
      failed = true;
      engine.stop();
      for (const mesh of [...entries.values()]) mesh.dispose?.();
      if (!(error instanceof WebGPUUnavailable)) console.error(error);
    },
    start(hdr = false, inputs?: SurfaceInputs) {
      if (running || failed) return;
      try {
        const range = hdr ? matchMedia("(dynamic-range: high)") : null;
        const changed = () => {
          engine.stop();
          engine.start(hdr, inputs);
        };
        range?.addEventListener("change", changed);
        stopWatchingRange = () => range?.removeEventListener("change", changed);
        running = startEngine(
          entries,
          engine.fail,
          range?.matches ?? false,
          inputs,
        );
      } catch (error) {
        engine.fail(error);
      }
    },
    stop() {
      stopWatchingRange?.();
      stopWatchingRange = undefined;
      const current = running;
      running = undefined;
      current?.dispose();
    },
    refreshColors() {
      running?.refreshColors();
    },
    requestMeasure(host?: HTMLElement) {
      running?.requestMeasure(host);
    },
    requestDraw(host?: HTMLElement) {
      running?.requestDraw(host);
    },
    release(mesh: Mesh) {
      running?.release(mesh);
    },
  };
  return engine;
}

/** One frame request serves all surfaces and all playback. */
function startEngine(
  meshes: Map<HTMLElement, Mesh>,
  fail: (error: unknown) => void,
  hdr: boolean,
  suppliedInputs?: SurfaceInputs,
) {
  let renderer: Renderer | undefined,
    disposed = false,
    raf = 0,
    layoutDirty = true,
    positionDirty = true;
  const input = suppliedInputs ? undefined : createInputs(window);
  const inputs = suppliedInputs ?? input!.inputs;
  const entries = new Map<HTMLElement, Entry>();
  // A measure includes a draw. A document change includes every host.
  let pending = new Map<HTMLElement, "draw" | "measure">();
  function schedule(host?: HTMLElement, measure = false) {
    if (disposed || !renderer) return;
    if (host) {
      if (measure || !pending.has(host))
        pending.set(host, measure ? "measure" : "draw");
    } else {
      positionDirty = true;
      layoutDirty ||= measure;
    }
    if (!raf) raf = requestAnimationFrame(draw);
  }
  const observers = observeDocument({
    invalidateLayout: () => schedule(undefined, true),
    invalidatePosition: () => schedule(),
    styleChanged: (host) => schedule(entries.has(host) ? host : undefined),
    refreshColors,
    playbackChanged(event) {
      const host = event.target;
      if (event.pseudoElement || !(host instanceof HTMLElement)) return;
      const entry = entries.get(host);
      if (!entry) return;
      entry.animations = host.getAnimations();
      schedule(host);
    },
  });
  const { resize, crossings, mutations, preference } = observers;
  let colors = new WeakMap<HTMLElement, ReturnType<typeof readSurfaceColors>>();
  function refreshColors() {
    colors = new WeakMap();
    schedule(undefined, true);
  }
  function readColors(element: HTMLElement) {
    let value = colors.get(element);
    if (!value) {
      value = readSurfaceColors(element, preference.matches);
      colors.set(element, value);
    }
    return value;
  }
  function detach(entry: Entry) {
    if (!entry.output) return;
    crossings.unobserve(entry.output.presentation.canvas);
    entry.output.presentation.dispose();
    if (entry.output.target) renderer?.release(entry.output.target);
    entry.output = undefined;
  }
  function drop(entry: Entry) {
    colors.delete(entry.mesh.element);
    detach(entry);
    const binding = entry.binding;
    entry.binding = undefined;
    try {
      entry.controller.abort();
      binding?.dispose?.();
    } finally {
      entry.unsubscribe();
      resize.unobserve(entry.mesh.element);
    }
  }
  function release(mesh: Mesh) {
    const entry = entries.get(mesh.element);
    if (entry?.mesh !== mesh) return;
    entries.delete(mesh.element);
    try {
      drop(entry);
    } catch (error) {
      fail(error);
    }
  }
  function connect(mesh: Mesh): Entry {
    const { element, material } = mesh;
    const controller = new AbortController();
    let binding: SurfaceBinding | undefined;
    try {
      const requestDraw = () => schedule(element);
      binding = material.bind?.({
        element,
        signal: controller.signal,
        inputs,
        readColors: () => readColors(element),
        requestDraw,
        requestMeasure: () => schedule(element, true),
      });
      binding?.measure?.();
      return {
        mesh,
        controller,
        binding,
        animations: element.getAnimations(),
        unsubscribe: material.parameters.subscribe(requestDraw),
      };
    } catch (error) {
      controller.abort();
      binding?.dispose?.();
      throw error;
    }
  }
  function draw() {
    raf = 0;
    if (disposed || !renderer) return;
    try {
      const work = pending;
      pending = new Map();
      const all = positionDirty;
      const measureAll = layoutDirty;
      positionDirty = layoutDirty = false;
      if (measureAll) {
        for (const [element, entry] of entries) {
          if (meshes.get(element) !== entry.mesh || !element.isConnected) {
            entries.delete(element);
            drop(entry);
          }
        }
      }

      // Finish DOM writes before reading any canvas positions.
      const ready = [];
      for (const element of all ? meshes.keys() : work.keys()) {
        const mesh = meshes.get(element);
        if (!mesh || !element.isConnected) continue;
        const measure = measureAll || work.get(element) === "measure";
        let entry = entries.get(element);
        if (!entry) {
          entry = connect(mesh);
          entries.set(element, entry);
          resize.observe(element);
        } else if (measure) entry.binding?.measure?.();
        // An empty draw program has a binding, but no presentation/resources.
        // Parameter notifications can make it drawable again through this path.
        if (!mesh.material.passes.length) {
          detach(entry);
          continue;
        }
        if (!entry.output) {
          const presentation = createPresentation(mesh);
          try {
            presentation.measure(renderer.limit, renderer.hdr);
            crossings.observe(presentation.canvas);
            entry.output = { presentation, visible: false };
          } catch (error) {
            presentation.dispose();
            throw error;
          }
        } else if (measure)
          entry.output.presentation.measure(renderer.limit, renderer.hdr);
        ready.push(entry);
      }
      mutations.takeRecords();
      const viewport = viewportBounds();
      const items = [];
      for (const entry of ready) {
        const output = entry.output!;
        const { presentation } = output;
        const moving = entry.animations.some(
          (a) => a.pending || a.playState === "running",
        );
        const layout = presentation.frame(
          entry.binding,
          // Pointer motion leaves offscreen bounds alone. Scrolling rechecks every box.
          all || output.visible || moving,
          viewport,
        );
        if (layout) {
          const target = (output.target ??= renderer.createTarget(
            presentation.canvas,
            entry.mesh.material,
            layout.byteLength,
          ));
          items.push({
            target,
            material: entry.mesh.material,
            layout,
            presentation,
            repaint: !output.visible,
          });
          if (moving) schedule(entry.mesh.element);
        }
        output.visible = !!layout;
      }
      renderer.draw(items);
      for (const item of items) item.presentation.activate();
    } catch (error) {
      fail(error);
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    observers.dispose();
    const errors: unknown[] = [];
    entries.forEach((entry) => {
      try {
        drop(entry);
      } catch (error) {
        errors.push(error);
      }
    });
    entries.clear();
    input?.dispose();
    renderer?.dispose();
    errors.forEach((error) => console.error(error));
  }
  const failed = (error: unknown) => {
    if (!disposed) fail(error);
  };
  void createRenderer(failed, hdr)
    .then((value) => {
      if (disposed) {
        value.dispose();
        return;
      }
      renderer = value;
      schedule();
    })
    .catch(failed);
  return {
    refreshColors,
    requestMeasure: (host?: HTMLElement) => schedule(host, true),
    requestDraw: (host?: HTMLElement) => schedule(host),
    release,
    dispose,
  };
}
