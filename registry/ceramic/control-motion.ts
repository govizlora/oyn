import type { MotionNumber } from "@oyn/core";

import defaults from "./button-defaults.json";

const defaultDuration = defaults.behavior.duration;

/** Sample an instant-push ease-out, independent of travel distance or frame rate. */
export function sampleControlMotion(
  origin: number,
  target: number,
  elapsed: number,
  durationMs = defaultDuration,
) {
  if (elapsed >= durationMs) return target;
  if (elapsed <= 0) return origin;
  return target + (origin - target) * (1 - elapsed / durationMs) ** 2;
}

/** Consumer-owned number source. No material writes or rendering work here. */
export function createControlMotion(
  view: Window,
  initial: number,
  duration = defaultDuration,
) {
  const reduced = view.matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new Set<(value: number) => void>();
  let position = initial,
    destination = initial,
    origin = initial,
    started = 0,
    frame = 0;

  function publish(value: number) {
    if (value === position) return;
    position = value;
    listeners.forEach((notify) => notify(value));
  }
  function advance(time: number) {
    publish(sampleControlMotion(origin, destination, time - started, duration));
  }
  function tick(time: number) {
    frame = 0;
    advance(time);
    if (position !== destination) frame = view.requestAnimationFrame(tick);
  }
  function snap() {
    view.cancelAnimationFrame(frame);
    frame = 0;
    publish(destination);
  }
  function snapIfReduced() {
    if (reduced.matches) snap();
  }
  reduced.addEventListener("change", snapIfReduced);
  return {
    get: () => position,
    on(_event: "change", listener: (value: number) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setTarget(value: number, transition: "animate" | "instant" = "animate") {
      if (transition === "instant" || reduced.matches) {
        destination = value;
        snap();
        return;
      }
      if (value === destination) return;
      const now = view.performance.now();
      if (frame) advance(now);
      origin = position;
      started = now;
      destination = value;
      if (!frame) frame = view.requestAnimationFrame(tick);
    },
    dispose() {
      view.cancelAnimationFrame(frame);
      reduced.removeEventListener("change", snapIfReduced);
      listeners.clear();
    },
  } satisfies MotionNumber & {
    setTarget(value: number, transition?: "animate" | "instant"): void;
    dispose(): void;
  };
}

export function wallLightMotion(view: Window): MotionNumber {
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
