import { ceramicDefaults } from "./defaults.js";
import { createParameters } from "@oyn/core";
import type {
  Material,
  MaterialInstance,
  MaterialUpdate,
  SurfaceBindingContext,
  SurfaceBinding,
} from "@oyn/core";
import {
  ceramicBinding,
  validateLight,
  type CeramicJoins,
} from "./interaction.js";
import { ceramicWGSL } from "./shaders.js";
import { receiverBounds } from "./bounds.js";
import {
  resolveCeramicParameters,
  snapshotCeramicOptions,
  type CeramicOptions,
} from "./parameters.js";

export type CeramicProps = CeramicOptions;
export type CeramicMaterial = MaterialInstance<CeramicProps> & {
  setWallLightPosition(value: number): void;
  update(props: Readonly<CeramicProps>): MaterialUpdate;
};

export const ceramic = {
  create: createCeramicMaterial,
} satisfies Material<CeramicProps>;

const property = "--oyn-elevation";
const registered = new WeakSet<Document>();

function elevationStyle(element: HTMLElement) {
  const doc = element.ownerDocument;
  const view = doc.defaultView!;
  if (!registered.has(doc)) {
    try {
      view.CSS.registerProperty({
        name: property,
        syntax: "<length>",
        inherits: false,
        initialValue: ceramicDefaults.initialElevation + "px",
      });
    } catch (error) {
      if ((error as DOMException).name !== "InvalidModificationError")
        throw error;
    }
    registered.add(doc);
  }
  return view.getComputedStyle(element);
}

export function createCeramicMaterial(
  options: CeramicOptions = {},
): CeramicMaterial {
  const initial = snapshotCeramicOptions(options);
  let key = JSON.stringify(initial);
  let wallLightPosition = 0;
  const targets = new Set<MaterialInstance>();
  // Keep each host's original shadow reservation when its finish is reconfigured.
  const reservations = new WeakMap<HTMLElement, number>();
  const bindFinish =
    (finish: CeramicOptions) =>
    (context: SurfaceBindingContext): SurfaceBinding => {
      const { element } = context;
      const style = elevationStyle(element);
      const readHeight = () => parseFloat(style.getPropertyValue(property));
      const reservation =
        reservations.get(element) ?? Math.max(0, readHeight());
      reservations.set(element, reservation);
      const joins = { start: false, end: false, vertical: false };
      const target = createResolvedMaterial(finish, reservation, joins);
      target.parameters.set(29, wallLightPosition);
      const input = ceramicBinding(context, style, joins, finish.light);
      const frost = finish.darkFrost ?? ceramicDefaults.darkFrost;
      let previous: ReturnType<typeof context.readColors> | undefined;
      const syncColors = () => {
        const colors = context.readColors();
        if (colors === previous) return;
        previous = colors;
        colors.rgba.forEach((channel, i) =>
          target.parameters.set(4 + i, channel),
        );
        const dark = colors.scheme === "dark";
        target.parameters.set(18, Number(dark));
        target.parameters.set(19, dark ? frost : 0);
      };
      syncColors();
      targets.add(target);
      context.signal.addEventListener("abort", () => targets.delete(target), {
        once: true,
      });
      return {
        material: target,
        frame(frame) {
          target.parameters.set(1, readHeight());
          return input.frame(frame);
        },
        measure() {
          syncColors();
          input.measure();
        },
      };
    };
  const material: CeramicMaterial = Object.assign(
    createResolvedMaterial(initial),
    {
      bind: bindFinish(initial),
      setWallLightPosition(value: number) {
        if (!Number.isFinite(value) || Math.abs(value) > 1)
          throw Error("Ceramic wall light position must be in [-1, 1].");
        wallLightPosition = value;
        material.parameters.set(29, value);
        targets.forEach((target) => target.parameters.set(29, value));
      },
      update(next: Readonly<CeramicProps>): MaterialUpdate {
        const nextConfig = snapshotCeramicOptions(next);
        const nextKey = JSON.stringify(nextConfig);
        if (key === nextKey) return;
        const resolved = createResolvedMaterial(nextConfig);
        key = nextKey;
        resolved.parameters.set(29, wallLightPosition);
        material.parameters = resolved.parameters;
        material.measurePadding = resolved.measurePadding;
        material.bind = bindFinish(nextConfig);
        return "layout";
      },
    },
  );
  return material;
}

/** Internal factory shared by imperative and declarative entry points. */
function createResolvedMaterial(
  options: CeramicOptions,
  reservedElevation: number = ceramicDefaults.initialElevation,
  joins: CeramicJoins = { start: false, end: false, vertical: false },
): MaterialInstance {
  validateLight(options.light);
  const { values, frostReachPerHeight } = resolveCeramicParameters(options);
  const paddingElevation = Math.max(
    0,
    reservedElevation,
    options.maxElevation ?? 0,
  );
  const parameters = createParameters(values);
  // Bounds and GPU consume the same f32 optical parameters.
  const shadow = parameters.snapshot().slice(12, 16);
  return {
    shader: ceramicWGSL,
    parameters,
    // The signed surface composites its own shadow, avoiding an empty draw pass
    // below the plane and a pipeline change when crossing it.
    passes: ["surface"],
    measurePadding(width, height) {
      const pad = receiverBounds(
        width,
        height,
        paddingElevation,
        shadow,
        frostReachPerHeight,
        parameters.get(8),
      );
      // Let the compositor meet the two canvas boxes at the same CSS edge.
      if (!joins.start && !joins.end) return pad;
      return joins.vertical
        ? {
            x: pad.x,
            y: joins.start ? 0 : pad.y,
            bottom: joins.end ? 0 : pad.y,
          }
        : {
            x: joins.start ? 0 : pad.x,
            y: pad.y,
            right: joins.end ? 0 : pad.x,
          };
    },
  };
}
