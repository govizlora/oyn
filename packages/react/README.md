# @oyn/react

React bindings and standard oyn materials. In a React 19 app, install `@oyn/react`. For plain DOM, use `@oyn/core` and `@oyn/materials`.

## React

```tsx
import { OynProvider, ceramic, useMaterial } from "@oyn/react";

function Key({ selected }: { selected: boolean }) {
  const ref = useMaterial({ material: ceramic });
  return (
    <button ref={ref} className="key" type="button" aria-pressed={selected}>
      Key
    </button>
  );
}

export function Example() {
  return (
    <OynProvider>
      <Key selected={false} />
    </OynProvider>
  );
}
```

`material` is a stable factory; its type determines the accepted `props`. When all fields are optional, omit `props` or pass `undefined` to use the material defaults.
`useMaterial` returns a ref and forwards committed configuration to Core.
Ordinary updates reuse the host's instance and canvas; changing the factory or
host replaces the instance. Do not create material definitions during render.
Prefer one provider per document so surfaces share the engine and its system theme listener.

Keep semantics, native props, focus and state in HTML or your UI SDK. Compose refs
onto the same DOM host, with only one material binding. Hosts must accept children;
use an explicit container for void/replaced elements. oyn does not wrap or reparent
DOM. CSS owns dimensions, radius, clipping and stacking.

### Applying Ceramic to an existing control

Ceramic is a general-purpose material for any UI surface, interactive or static.
Use it for a whole surface, such as a panel, or for one visible part, such as a
slider thumb. The host must be suitable for a material binding as described below.

Read the control's **light-mode appearance** as a relief profile. Choose elevation
per visible part, not per component name. This is a design convention for the
consumer, not a rule Ceramic infers from CSS or events.

| Visual cue in the native design | Ceramic interpretation |
| --- | --- |
| A part reads darker than its surroundings, like a slider groove, a darkened checkbox well or a text input field | Recess it: use negative elevation. |
| A white face needs a border to distinguish it from the surrounding white surface, like a slider thumb | Raise it: use positive elevation. |

Focus lifts; pressure lowers. These are **directions**, not fixed signs: a focused
input can be less recessed and still below zero. A pressed raised button can sink
toward zero or below it. Choose one elevation for the current combination of
states: pressing a focused control lowers it relative to its focused resting
height. Ceramic does not draw a focus ring. Leave the browser or UI SDK in
charge of visible keyboard focus; do not suppress its indicator or substitute relief.

For example, a switch can have a recessed track and a raised Ceramic thumb.
Bind the thumb's material ref to the SDK's exposed thumb node, composing refs if
needed. Leave focus, keyboard handling, form behavior and checked state on the
switch root. Let the SDK position the thumb from its checked state; use the
root's exposed focus/press state to lift or lower the thumb. Checked is not
pressed: toggling on need not leave the thumb sunken after release.

Bind only to a node that can host a canvas. For a native input, use an explicit
visual container without moving the input's semantics onto it. If an SDK exposes
no suitable host or slot, don't query private markup or recreate its behavior to
attach a material. Verify keyboard operation, visible focus and the native CSS
appearance without WebGPU.

### CSS fallback

Without WebGPU, the registry components keep their CSS appearance, layout, labels, keyboard focus and native interactions. CSS still positions the selected tab and navigation indicator.

For an app-specific fallback, target the host with `:not([data-oyn-active])`. Core adds the attribute after drawing the surface and removes it if rendering fails.

## Without React

```ts
import { createEngine, createSurface } from "@oyn/core";
import { ceramic } from "@oyn/materials";

export function mount(element: HTMLElement) {
  const engine = createEngine();
  const surface = createSurface(engine, {
    material: ceramic,
    props: { maxElevation: 24 },
  });
  element.style.setProperty("--oyn-elevation", "8px");
  const unbind = surface.bind(element);
  engine.start();
  element.style.setProperty("--oyn-elevation", "16px");
  return () => {
    unbind?.();
    engine.stop();
  };
}
```

This is the same lifecycle as React, not another adapter. A Surface handle can
bind several distinct hosts; each gets its own instance. Share the engine across
surfaces rather than allocating one per element.

## Ceramic controls

Set `--oyn-surface-color` on the host to choose the pigment. Each host defaults to transparent, including surfaces nested inside a colored surface. For example, `.save { --oyn-surface-color: oklch(55% 0.16 245); }`. For a system-aware pair, set `color-scheme: light dark` on the page and use `light-dark()` for the token. The registry stylesheet includes this color scheme.

The provider samples this CSS on binding, system color scheme changes and root theme changes (`.dark`, `data-theme` or inline `color-scheme`). After a custom palette edit, call the function returned by `useRefreshColors()`, or `engine.refreshColors()` with the DOM API.

| Input          | Meaning                                                                                              |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| `--oyn-elevation` (CSS) | Signed relief on this host: positive raised, zero flat, negative recessed. Defaults to 8px. |
| `maxElevation` | Nonnegative exterior-space budget, not a clamp or animation target; omission reserves initial height |
| `coreRadius`, `mainDiffuserRadius`, `sideDiffuserRadius` | Key light core, Key light halo and Edge light radii in CSS pixels. |
| `sideLightHeight` | Height of the Edge light above the raised face or recess opening, in CSS pixels. |
| `light`        | Pointer/fixed source, viewport position, and independent leave/blur/hidden policies                  |

Reserve animation overshoot with `maxElevation`; elevation changes alone do not
grow the budget. Updating `maxElevation` recalculates bounds, but cannot shrink
below the initial reserved height. Use a uniform CSS corner radius; it is read when the host is measured.

`light` defaults to pointer, fallback position `(100, 100)`, and `hold` on leave,
blur and hidden. `return` jumps immediately to the fallback; it is not animation.
`source: "fixed"` fixes the position used by the Key light, Edge light and Shadow light. Ground glow still follows the pointer.

The full typed option reference is [CeramicOptions](https://github.com/govizlora/oyn/blob/main/packages/materials/src/ceramic/parameters.ts);
[ceramicDefaults](https://github.com/govizlora/oyn/blob/main/packages/materials/src/ceramic/defaults.ts) exposes the preset.
The browser interpolates the registered, non-inherited CSS length. Core keeps its
existing draw loop awake during CSS transitions and keyframe animations on bound
hosts. Instant state changes request one frame. After a silent stylesheet edit,
call `engine.requestDraw(host)` for one surface or `engine.requestDraw()` for the whole scene. Use the scene-wide call when a host moves other surfaces or changes their inherited styles. For a script that plays an animation without changing
the host's style attribute (such as `element.animate()`), request a draw on each
active frame or publish its values to the host as shown below.

`OynProvider` requests HDR on supported displays by default. Use `hdr={false}` to keep surfaces in SDR. The provider also accepts a stable `inputs` object.
Supplied `SurfaceInputs` replace default browser listeners; the caller owns their
lifetime. Changing `hdr` or input identity restarts engine resources, so do not
recreate input sources during render.

For module boundaries and runtime ownership, see the
[architecture contract](https://github.com/govizlora/oyn/blob/main/README.md#architecture).

### External animation

For a MotionValue or another numeric source, publish its value to the same CSS property.
Do not also apply a CSS transition if the library already interpolates the height.

```ts
import { bindMotion, type MotionNumber } from "@oyn/core";

export function driveHeight(host: HTMLElement, height: MotionNumber) {
  return bindMotion(height, px => host.style.setProperty("--oyn-elevation", px + "px"));
}
```

An inline style write wakes the engine. Unsubscribe when the host is released.
For native CSS transitions, write the state in CSS instead:

```css
.key { --oyn-elevation: 8px; }
.key:focus-visible { --oyn-elevation: 24px; }
.key:active { --oyn-elevation: 2px; }
@media (prefers-reduced-motion: no-preference) {
  .key { transition: --oyn-elevation 100ms ease-out; }
}
```

## Particle

Use `@oyn/materials` for loading skeletons. Bind it to a placeholder
that accepts children. Its measured box and uniform CSS corner radius bias the
grain distribution; they do not clip it. Leave overflow visible for the long
exit trajectories. Keep loading semantics and the CSS fallback on the consumer
side (hide the fallback fill only while `data-oyn-active` is present).

```ts
import { createEngine, createSurface } from "@oyn/core";
import { particle } from "@oyn/materials";

export function placeholder(engine: ReturnType<typeof createEngine>, host: HTMLElement) {
  const color = "#a2adcf";
  const surface = createSurface(engine, { material: particle, props: { color } });
  const unbind = surface.bind(host);
  return {
    frame(time: number, exit: number) { surface.update({ color, time, exit }); },
    dispose() { unbind?.(); },
  };
}
```

`color` is an opaque sRGB pigment (HEX or numeric rgb(), transparent when omitted).
Choose it for the surrounding background; Particle does not switch themes.
`time` is instantaneous animation time in seconds (default 0); `exit` is
dispersion progress in [0, 1] (default 0). The consumer drives both, can hold
time still for reduced motion, and unbinds after dispersion. Particle uses the
shared pointer while the page is visible and focused. Movement displaces grain
centers without changing their radii; the wake settles as `time` advances. Particle releases
its subscription on unbind, and reserves 180 CSS pixels of padding per side.
