## Ceramic pointer lighting

The polished bevel reflects the light by default. Set `pointerGlow: true` to add a circular reflection and halo to the face. The registry Button enables this for every variant. On a flat face the core diameter at half brightness is the active rim width divided by the square root of `sharpness`. The same rim width sets the span of the polished bevel. Its curved surface reflects the approaching light as an arc. Set `pointerGlowRadius` for the reach of the surrounding halo and `pointerGlowStrength` for the emitter brightness. These settings apply at positive, zero and negative elevation. In light environments, `shadowDirectionScale` controls how far the cast shadow moves away from the source. Contact shadows stay close to the surface.

```ts
import { createCeramicMaterial } from "@oyn/materials";

const material = createCeramicMaterial({
  elevation: 12,
  pointerGlow: true,
  pointerGlowStrength: 0.84,
  pointerGlowRadius: 120,
  shadowDirectionScale: 6,
});
```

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
