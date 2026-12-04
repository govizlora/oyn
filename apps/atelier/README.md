# Porcelain recorder

From the workspace root run `npx vite --host 127.0.0.1 --port 4179`, then open <http://127.0.0.1:4179/apps/atelier/>. Choose a take, press Play, and grab the disc and turn it around its center, or use the arrow keys to seek. During playback, drag the disc forward or backward to scratch the take; release to resume at that point. When stopped, the disc stays where you leave it. Switch Loop off for hard stops at both ends. Loop supports tap, horizontal drag and Space. Record requests microphone access. Stop ends capture. Takes stay in memory for the session. The four starting sounds are rain, ocean surf, felt piano and birds in a grove. The recorder opens on the rain take.

The geometry comes from `concepts/recorder/porcelain-record/oyn-record.blend`. Each switch, button, display and rotating disc has its own DOM element. The local OYN material calculates the spherical cuts, capsule, rounded edges and finish under a shared studio light. The transport position sets both the disc rotation and the material's orientation relative to the light. The instrument loads no Blender pictures; native CSS remains usable without WebGPU.

- Move the pointer across the display to lift the nearby waveform bars. Leave the display to return the lift to the orange playhead. Run `node apps/atelier/check-wave.mjs` to check both interactions.
- `?view=shoulder` uses the same instrument and controls, tilted 18 degrees.
- `compare.html` pairs Blender and browser captures at three wheel positions and the shoulder angle.
- With Vite running, `node apps/atelier/inspect.mjs` exercises rendering, recording, transport, switch, phone layout and the CSS fallback, and refreshes the browser captures.
- Move the pointer across the window to move the softbox. One OYN pointer snapshot drives the light on the glaze, machined edges, engraving walls and shadow receivers. Leaving the window restores the resting studio pose.
- `node apps/atelier/studies/porcelain/light-check.mjs` compares opposite light positions and checks the resting frame after pointer exit. The engraved wordmark's signed-distance field is generated from the Blender cutter outlines by `engraving.mjs`; no highlights are baked in.

## Assign a finish to a shape

Open [the sample board](./samples.html) to compare a flat plate and a dished cap in both finishes. The board uses the same shape baker and material recipes as the recorder and imports no recorder layout or engraving.

```js
import { createEngine, createSurface } from "@oyn/core";
import { bakeShape } from "./shapes.js";
import { aluminum, porcelain, defineFinish } from "./finish.js";

const shape = bakeShape({
  size: [120, 76, 12], corner: 9.6, lip: 1.6,
  dish: { opening: 23, radius: 66, barrel: 7 },
});
const engine = createEngine();
createSurface(engine, { material: porcelain(shape), props: {} }).bind(button);
createSurface(engine, { material: aluminum(shape), props: {} }).bind(plate);
engine.start();
```

Give the hosts the shape’s aspect ratio and native fallback styling. Omit `dish` for a solid plate. All distances use the same local units; `opening` is the cut radius at the face, and `barrel` is half the straight length between spherical ends. For new stock, try `defineFinish({color:[.68,.63,.58], gloss:.12, roughness:.32})` with either shape.

Bake once per shape. The output is plain geometry data and can be serialized as JSON or generated at build time. The axisymmetric cut needs only a radial slope table. The aluminum shells use Blender-sampled edge sections; circular fillets stay analytic. Colors, highlights and moving shadows are never baked. This demo does not load arbitrary meshes or the archived CSG binary format. The recorder supplies its own cast shadows, switch, spindle details and engraving through its studio setup.
