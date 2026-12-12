import { ceramicUniforms } from "./uniforms.js";
import type { Material, MaterialInstance, MaterialUpdate } from "@oyn/core";
import { bindLighting, sameLight } from "./lighting.js";
import { ceramicGeometry } from "./geometry.js";
import { ceramicWGSL } from "./shaders.js";
import { boundsChanged, receiverBounds } from "./bounds.js";
import { resolveCeramicParameters, type CeramicOptions } from "./parameters.js";

export type CeramicProps = CeramicOptions;
export type CeramicMaterial = MaterialInstance<CeramicProps> & {
  setWallLightPosition(value: number): void;
  update(props: Readonly<CeramicProps>): MaterialUpdate;
};

export const ceramic = {
  create: createCeramicMaterial,
} satisfies Material<CeramicProps>;

export function createCeramicMaterial(
  options: CeramicOptions = {},
): CeramicMaterial {
  let settings = resolveCeramicParameters(options);
  const uniforms = ceramicUniforms(settings);
  const geometry = ceramicGeometry();
  return {
    shader: ceramicWGSL,
    parameters: uniforms.parameters,
    passes: ["surface"],
    setWallLightPosition(value) {
      if (!Number.isFinite(value) || Math.abs(value) > 1)
        throw Error("Ceramic wall light position must be in [-1, 1].");
      uniforms.wall(value);
    },
    update(next) {
      const previous = settings;
      settings = resolveCeramicParameters(next);
      uniforms.configure(settings);
      if (boundsChanged(previous, settings)) return "layout";
      if (!sameLight(previous.light, settings.light)) return "draw";
    },
    bind(context) {
      const shape = geometry.bind(context.element);
      const lighting = bindLighting(context, () => settings.light);
      return {
        measure() {
          uniforms.measure(context.readColors(), shape.measure());
        },
        frame(frame) {
          uniforms.frame(shape.elevation(), lighting(frame));
        },
      };
    },
    measurePadding(width, height) {
      return geometry.clip(
        receiverBounds(width, height, geometry.reservation, settings),
      );
    },
  };
}
