import { bindMotion, type Material, type MotionNumber } from "@oyn/core";
import { createCeramicMaterial, type CeramicOptions } from "@oyn/react";

export const loadingCeramic = {
  create(options: CeramicOptions) {
    const surface = createCeramicMaterial(options);
    surface.dispose = bindMotion(
      wallLightMotion(window),
      surface.setWallLightPosition,
    );
    return surface;
  },
} satisfies Material<CeramicOptions>;

function wallLightMotion(view: Window): MotionNumber {
  const reduced = view.matchMedia("(prefers-reduced-motion: reduce)");
  const started = view.performance.now();
  const get = () =>
    reduced.matches
      ? 0
      : -Math.cos(((view.performance.now() - started) * 2 * Math.PI) / 2400);
  return {
    get,
    on(_, publish) {
      let frame = 0;
      function tick() {
        publish(get());
        if (!reduced.matches) frame = view.requestAnimationFrame(tick);
      }
      function restart() {
        view.cancelAnimationFrame(frame);
        tick();
      }
      restart();
      reduced.addEventListener("change", restart);
      return () => {
        reduced.removeEventListener("change", restart);
        view.cancelAnimationFrame(frame);
      };
    },
  };
}
