## Ceramic

### Shape and interaction

Measure elevation from the surrounding surface in CSS pixels. Positive values raise the face, zero sits flush and negative values form a recess. Scale corner radius with the control and subtract the inset for nested corners.

On a recessed surface, `insetWallWidth` sets the horizontal distance in CSS pixels from the opening to the flat floor. Deeper presses steepen the wall within that width. The wall is steepest at the opening and follows a rational curve into the flat floor. Lighting and shadow use this same profile.

| Control | At rest | Hover or keyboard focus | Held down |
| --- | --- | --- | --- |
| Primary and Secondary Button | Raised | Lifts | Moves down 22 px from its current position |
| Ghost Button and unselected Side Nav item | Flush | Shallow recess | Deeper recess |
| Selected Side Nav item | Raised Secondary or Primary face | Lifts | Moves down by the Ghost press distance |

Show interaction through relief and light. Avoid painted borders, outlines and text underlines. A quick press should reach its pressed height before release.

### Finish and light

Set `color` for a pigmented ceramic face. Primary uses `light-dark(#000, #e3e3e3)` and `surfaceContactShade: 0.4` to darken its pigment near the ground. Keep the active host background transparent. Provide a CSS fallback when WebGPU is unavailable.

The pigment, edge reflections and shadows use the same lighting on every background. A `light-dark()` pair changes only the pigment.

- **Face gradient.** Set `faceGradient` to zero to turn off directional shading. Negative values swap the bright and shaded sides.
- **Reflections.** Enable `pointerGlow` to reflect a soft circular lamp in the glaze. A low diffuser follows the same pointer and lights the shoulder facing it. Set its size in CSS pixels with `pointerGlowRadius`, the radius multiplier of its soft diffuser with `pointerGlowSpread`, its radiance with `pointerGlowStrength`, and the polish with `sharpness`. The face, bevel, recessed wall and joined groove use their geometric normals and the same dielectric interface (index 1.5). Single scattering approximates light returning from the body. At normal incidence a white slab transmits about 2.8% of the background and a black slab about 0.3%, using Beer–Lambert attenuation. `rim` sets the width of the rounded shoulder. Its quartic cross-section joins the gently crowned face with continuous curvature and reaches a vertical tangent at the CSS outline. Pigmented surfaces also reflect a dim environment that is brightest near the horizon.
- **Shadow.** `shadowDistanceLimit` sets the lateral light offset that the shadow projection approaches as the pointer moves away (default 480 CSS pixels). Lowering the shadow light to the raised face fades out the cast shadow. Contact shadows stay close to the face. A zero distance limit keeps the cast shadow centered.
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
