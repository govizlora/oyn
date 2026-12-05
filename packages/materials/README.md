## Ceramic

### Shape and interaction

Measure elevation from the surrounding surface in CSS pixels. Positive values raise the face, zero sits flush and negative values form a recess. Use bevels and rounded lips to show edges. Scale corner radius with the control and subtract the inset for nested corners.

| Control | At rest | Hover or keyboard focus | Held down |
| --- | --- | --- | --- |
| Primary and Secondary Button | Raised | Lifts | Drops to +2px by default |
| Ghost Button and unselected Side Nav item | Flush | Shallow recess | Deeper recess |
| Selected Side Nav item | Raised Secondary or Primary face | Lifts | Recesses |

Show interaction through relief and light. Avoid painted borders, outlines and text underlines. A quick press should reach its pressed height before release.

### Finish and light

Set `color` for an opaque face. Primary uses `light-dark(#000, #e3e3e3)` and `surfaceContactShade: 0.4` to darken its pigment near the ground. Keep the active host background transparent. Provide a CSS fallback when WebGPU is unavailable.

Choose matte for light pigments to show the shape with a broad gradient. Choose glossy for dark pigments to catch the light on the polished bevel and face. Ceramic picks the finish from the resolved pigment by default, including each color in a `light-dark()` pair. Transparent faces follow the surrounding color scheme. Set `finish: "matte"` or `finish: "glossy"` to override the choice. Secondary uses `light-dark(#f5f5f5, #0a0a0a)` to match the docs background.

- **Matte finish.** Adjust `lightSurfaceTop` and `lightSurfaceShade` for the directional gradient and `lightEdgeShade` for the backlit bevel.
- **Glossy finish.** Enable `pointerGlow` for a face reflection from the same light as the polished rim. Its core diameter at half brightness is the rim width divided by the square root of `sharpness`. Set `pointerGlowRadius` for halo reach and `pointerGlowStrength` for brightness. Values above 1 can exceed diffuse white on HDR displays.
- **Shadow.** In light environments, `shadowDirectionScale` controls how far the cast shadow moves. Contact shadows stay close to the face.
- **Loading.** On a recessed face, enable `wallLight` and drive `setWallLightPosition` from −1 (left) to 1 (right). Hold it at 0 for reduced motion.

### Joined edges

`ButtonGroup` places keys edge to edge. Each key forms half of the shared groove and moves independently. For custom groups, remove the gap, square the touching corners and set `--oyn-ceramic-join-start: 1` or `--oyn-ceramic-join-end: 1` on each joined side. Set `--oyn-ceramic-join-axis: y` for a column. Tabs use one raised indicator sliding inside a recessed track.

## Machined surfaces

Bind `machined` to a rounded DOM host. Set a uniform circular corner radius in CSS; the material reads it when the host is measured. The signed relief is relative to the shorter side. A negative value forms an inset edge. Use `satin` for a grained metal face, `polymer` for a matte cap, `polished` for reflective hardware, or `glass` for a dark glazed display. Glass shades its own face and rim; it does not refract content behind the host.

```ts
import { createEngine, createSurface } from "@oyn/core";
import { machined } from "@oyn/materials";

const engine = createEngine();
const surface = createSurface(engine, {
  material: machined,
  props: { finish: "satin", color: "#dadbdd", relief: 0.025 },
});
surface.bind(document.querySelector("button"));
engine.start();
```

For a curved cord, bind `filament` to its rectangular bounding element. Supply seven `[x, y]` points in host-relative coordinates: two cubic Bézier segments share point four. The tube radius is a fraction of the shorter side, greater than zero and at most 0.5. Leave room for the curve inside the host. Give each host native CSS for when WebGPU is unavailable.

### Shadows between adjacent parts

Bind `keybed` to the surface below a group of raised parts. Give it their rounded footprints in the receiver’s CSS-pixel coordinates: `{ x, y, width, height, radius, rise }`. Measure those footprints again when the layout changes. The receiver estimates how much of the overhead light and sky the surrounding parts block, including at junctions. It supports up to 32 axis-aligned parts with uniform corner radii.

When a machined part casts onto this receiver, use `castShadow: false` on that part. Its top and bevel still render. Use the same rise for both surfaces: a machined face's relative relief is `rise / Math.min(width, height)`.

Use `section: "barrel"` on an upright cylindrical part such as a cable plug. Its face curves across the host width; the CSS outline still sets the silhouette. Omit it for the default plate section.
