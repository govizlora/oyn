import { createContext, useContext, useMemo, type Ref } from "react";
import { mergeProps } from "@ui-sdk/react/primitive";
import {
  type Material,
  type MaterialInstance,
  type SurfaceBindingContext,
} from "@oyn/core";
import { bindMotion } from "@oyn/core";
import { wallLightMotion } from "./control-motion";
import type { CeramicOptions } from "@oyn/materials";
import { createCeramicMaterial, useMaterial } from "@oyn/react";
import { bindAnimatedElevation } from "./animated-elevation";

export const CeramicFactoryContext = createContext(createCeramicMaterial);

// Idle elevation of a flat control.
const flat = 0;
const unavailable =
  ":disabled,[aria-disabled=true],[data-disabled],[aria-busy=true],[data-pending]";
const actionable =
  "button,a[href],summary,[role=button],[role=switch],[role=tab]";

/** UI owns gestures and animation values; Surface only binds and renders them. */
type ControlState = {
  rest: number | null;
  hoverOffset?: number;
  pressDistance: number;
  maxElevation?: number;
};

const createControl = (
  createMaterial: typeof createCeramicMaterial,
  surface?: CeramicOptions,
  duration?: number,
  reservation?: number,
  interactionTarget?: (host: HTMLElement) => HTMLElement,
): Material<ControlState> => ({
  create(initial) {
    let { rest, hoverOffset, pressDistance } = initial;
    const maxElevation = Math.max(8, rest ?? flat, reservation ?? 0);
    const source = createMaterial({
      ...surface,
      elevation: rest ?? flat,
      maxElevation,
    });
    let respond: (() => void) | undefined;
    // Extend only the binding, preserving the source material's live contract.
    const material: MaterialInstance<ControlState> = Object.create(source, {
      bind: {
        value(context: SurfaceBindingContext) {
          const { motion, binding } = bindAnimatedElevation(
            source,
            context,
            rest ?? flat,
            () => false,
            duration,
          );
          const element =
            interactionTarget?.(context.element) ?? context.element;
          const doc = element.ownerDocument;
          const view = doc.defaultView!;
          const options = { signal: context.signal };
          if (surface?.wallLight) {
            const stop = bindMotion(
              wallLightMotion(view),
              source.setWallLightPosition,
            );
            context.signal.addEventListener("abort", stop, { once: true });
          }
          let hovered =
            view.matchMedia("(hover: hover)").matches &&
            element.matches(":hover");
          let focused = element.matches(":focus-visible");
          let key: string | undefined;
          let pointer: { id: number; inside: boolean } | undefined;
          let wasPressed = false;
          let pressOrigin = 0;
          let pressFrame = 0;

          function releasePointer() {
            pointer = undefined;
            doc.removeEventListener("pointerup", endPointer, true);
            doc.removeEventListener("pointercancel", endPointer, true);
          }
          function update() {
            const disabled =
              element.matches(unavailable) || !!element.closest("[inert]");
            if (disabled) {
              releasePointer();
              key = undefined;
              hovered = focused = false;
            }
            const idle = rest ?? flat;
            const enabled = !disabled && element.matches(actionable);
            const pressed = enabled && (key !== undefined || !!pointer?.inside);
            // A trackpad can send both edges of a tap before the next paint.
            if (pressFrame && enabled && !pressed) return;
            if (pressed && !wasPressed) pressOrigin = motion.get();
            const target = !enabled
              ? idle
              : pressed
                ? pressOrigin - pressDistance
                : hovered || focused
                  ? hoverOffset === undefined
                    ? Math.min(-2.8, idle - 1.6)
                    : idle + hoverOffset
                  : idle;
            motion.setTarget(
              target,
              pressed || wasPressed ? "instant" : "animate",
            );
            if (pressed && !wasPressed && !pressFrame) {
              pressFrame = view.requestAnimationFrame(() => {
                pressFrame = 0;
                update();
              });
            }
            wasPressed = pressed;
          }
          function endPointer(event: PointerEvent) {
            if (event.pointerId !== pointer?.id) return;
            if (event.type === "pointercancel") hovered = false;
            releasePointer();
            update();
          }
          element.addEventListener(
            "pointerenter",
            (event) => {
              hovered = event.pointerType !== "touch";
              if (pointer?.id === event.pointerId) pointer.inside = true;
              update();
            },
            options,
          );
          element.addEventListener(
            "pointerleave",
            () => {
              hovered = false;
              if (pointer) pointer.inside = false;
              update();
            },
            options,
          );
          function beginPointer(event: PointerEvent) {
            if (!event.isPrimary || pointer || !(event.buttons & 1)) return;
            pointer = { id: event.pointerId, inside: true };
            doc.addEventListener("pointerup", endPointer, true);
            doc.addEventListener("pointercancel", endPointer, true);
            update();
          }
          element.addEventListener("pointerdown", beginPointer, options);
          element.addEventListener(
            "gotpointercapture",
            (event) => {
              if (
                event.pointerType === "touch" &&
                element.parentElement?.hasAttribute("data-oyn-slide")
              )
                beginPointer(event);
            },
            options,
          );
          // Pointer capture can suppress enter/leave. It must not extend the
          // material's hit area or leave a key pressed after an outside release.
          element.addEventListener(
            "pointermove",
            (event) => {
              if (pointer?.id !== event.pointerId) return;
              const bounds = element.getBoundingClientRect();
              pointer.inside =
                event.clientX >= bounds.left &&
                event.clientX < bounds.right &&
                event.clientY >= bounds.top &&
                event.clientY < bounds.bottom;
              hovered = event.pointerType !== "touch" && pointer.inside;
              update();
            },
            options,
          );
          element.addEventListener(
            "lostpointercapture",
            () => {
              releasePointer();
              update();
            },
            options,
          );
          element.addEventListener(
            "focus",
            () => {
              focused = element.matches(":focus-visible");
              update();
            },
            options,
          );
          element.addEventListener(
            "blur",
            () => {
              focused = false;
              key = undefined;
              update();
            },
            options,
          );
          element.addEventListener(
            "keydown",
            (event) => {
              if (
                event.target !== element ||
                event.altKey ||
                event.ctrlKey ||
                event.metaKey
              )
                return;
              if (
                event.key === "Enter" ||
                (event.key === " " && !element.matches("a[href]"))
              ) {
                key = event.key;
                update();
              }
            },
            options,
          );
          element.addEventListener(
            "keyup",
            (event) => {
              if (event.key !== key) return;
              key = undefined;
              update();
            },
            options,
          );
          view.addEventListener(
            "blur",
            () => {
              releasePointer();
              key = undefined;
              hovered = focused = false;
              update();
            },
            options,
          );
          respond = update;
          update();
          context.signal.addEventListener(
            "abort",
            () => {
              releasePointer();
              view.cancelAnimationFrame(pressFrame);
              respond = undefined;
            },
            { once: true },
          );
          return binding;
        },
      },
    });
    return Object.assign(material, {
      update(next: Readonly<ControlState>) {
        if (
          rest === next.rest &&
          hoverOffset === next.hoverOffset &&
          pressDistance === next.pressDistance
        )
          return;
        ({ rest, hoverOffset, pressDistance } = next);
        if (respond) respond();
        return "draw";
      },
    });
  },
});

export function useCeramicControl(
  rest: number | null,
  ref: Ref<HTMLElement> | undefined,
  options: Pick<
    ControlState,
    "hoverOffset" | "pressDistance" | "maxElevation"
  > & {
    surface?: CeramicOptions;
    duration?: number;
    interactionTarget?: (host: HTMLElement) => HTMLElement;
  },
) {
  const { surface, duration, maxElevation, interactionTarget, ...interaction } =
    options;
  const createMaterial = useContext(CeramicFactoryContext);
  const control = useMemo(
    () => createControl(createMaterial, surface, duration, maxElevation, interactionTarget),
    [createMaterial, surface, duration, maxElevation, interactionTarget],
  );
  const bind = useMaterial({
    material: control,
    props: { rest, ...interaction },
  });
  return {
    ...useMemo(() => mergeProps({ ref: bind }, { ref }), [bind, ref]),
    "data-oyn-control": "",
    "data-oyn-face": rest === null ? "outline" : rest < 0 ? "well" : "key",
  } as const;
}
