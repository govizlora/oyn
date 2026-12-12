import type { Mesh } from './types/scene.js';
import type { SurfaceBinding } from './types/material.js';

export function viewportBounds() {
  const view = window.visualViewport;
  const left = view?.offsetLeft ?? 0, top = view?.offsetTop ?? 0;
  return {
    left, top,
    right: left + (view?.width ?? document.documentElement.clientWidth),
    bottom: top + (view?.height ?? document.documentElement.clientHeight),
  };
}

/** A canvas belongs only to its own element. Native DOM owns clipping and stacking. */
export function createPresentation(mesh: Mesh) {
  const host = mesh.element;
  const position = host.style.position,
    isolation = host.style.isolation;
  const positioned = getComputedStyle(host).position === 'static';
  if (positioned) host.style.position = 'relative';
  host.style.isolation = 'isolate';
  // Keep the padded bitmap out of scrollable overflow. The host-sized layer
  // owns layout bounds; layout containment keeps exterior ink from enlarging
  // ancestor scroll areas without clipping that ink.
  const layer = document.createElement('span');
  layer.dataset.oynLayer = '';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText =
    'position:absolute;inset:0;display:block;pointer-events:none;z-index:-1;contain:layout;';
  const canvas = document.createElement('canvas');
  canvas.dataset.oynCanvas = '';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;pointer-events:none;display:block;';
  layer.append(canvas);
  host.append(layer);
  function activate() {
    host.toggleAttribute('data-oyn-active', true);
  }
  let cachedBounds: DOMRect | undefined;
  let width = 0, height = 0;
  let layout: Float32Array<ArrayBuffer>;
  function measure(limit: number, hdr: boolean) {
    // React may replace a text label or append new content after the bitmap.
    // Keep the original layer last so content retains its DOM order.
    if (host.lastChild !== layer) host.append(layer);
    // Adjacent border boxes can meet between CSS pixels. Keep that boundary
    // in local CSS space, including when an ancestor is transformed.
    const style = getComputedStyle(host);
    const borderBox = style.boxSizing === 'border-box';
    width = (borderBox && parseFloat(style.width)) || host.offsetWidth;
    height = (borderBox && parseFloat(style.height)) || host.offsetHeight;
    cachedBounds = undefined;
    const pad = mesh.material.measurePadding(width, height);
    if (![pad.x, pad.y, pad.right ?? pad.x, pad.bottom ?? pad.y].every((v) => Number.isFinite(v) && v >= 0))
      throw Error('Invalid material padding.');
    const cssW = width + pad.x + (pad.right ?? pad.x),
      cssH = height + pad.y + (pad.bottom ?? pad.y);
    const w = Math.max(1, Math.ceil(cssW * devicePixelRatio)),
      h = Math.max(1, Math.ceil(cssH * devicePixelRatio));
    if (Math.max(w, h) > limit)
      throw Error(`Surface canvas ${w} × ${h} exceeds GPU limit ${limit}.`);
    const next = new Float32Array([
      cssW, cssH, w / cssW, h / cssH,
      pad.x, pad.y, width, height,
      Number(hdr), 0, 0, 0,
    ]);
    if (!layout || next.some((v, i) => v !== layout[i])) layout = next;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.style.left = `${-pad.x - host.clientLeft}px`;
    canvas.style.top = `${-pad.y - host.clientTop}px`;
  }
  function frame(
    binding: SurfaceBinding | undefined,
    positionDirty: boolean,
    viewport: ReturnType<typeof viewportBounds>,
  ) {
    if (!cachedBounds || positionDirty)
      cachedBounds = canvas.getBoundingClientRect();
    const bounds = cachedBounds;
    if (
      !host.isConnected ||
      !width ||
      !height ||
      !bounds.width ||
      !bounds.height ||
      bounds.right <= viewport.left || bounds.left >= viewport.right ||
      bounds.bottom <= viewport.top || bounds.top >= viewport.bottom
    )
      return null;
    binding?.frame?.({
      element: host,
      width,
      height,
      toLocal: (point) => ({
        x: ((point.x - bounds.left) * layout[0]) / bounds.width,
        y: ((point.y - bounds.top) * layout[1]) / bounds.height,
      }),
    });
    return layout;
  }
  function dispose() {
    host.removeAttribute('data-oyn-active');
    layer.remove();
    canvas.width = canvas.height = 0;
    if (positioned && host.style.position === 'relative')
      host.style.position = position;
    if (host.style.isolation === 'isolate') host.style.isolation = isolation;
  }
  return { canvas, measure, frame, activate, dispose };
}
