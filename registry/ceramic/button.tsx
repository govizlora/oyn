"use client";

import "./oyn-button.css";
import {
  createContext,
  useContext,
  useMemo,
  useRef,
  type PointerEvent,
  type TouchEvent,
  type Ref,
  type ComponentProps,
} from "react";
import { mergeProps } from "@ui-sdk/react/primitive";
import { Button as Action } from "@ui-sdk/react/button";
import { useCeramicControl } from "./ceramic-control";

import type { CeramicOptions } from "@oyn/materials";
import { buttonColors } from "./button-colors";
import defaults from "./button-defaults.json";

export * from "@ui-sdk/react/button";

type ButtonSettings = Pick<typeof defaults, "behavior"> & {
  colors?: typeof defaults.colors;
  surface?: Omit<CeramicOptions, "elevation" | "maxElevation">;
};
export const ButtonSettingsContext = createContext<ButtonSettings>(defaults);

type TextSize = "xs" | "sm" | "default" | "lg";
type GroupDefaults = { disabled?: boolean; size?: TextSize };
const GroupContext = createContext<GroupDefaults>({});

type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";

export function useButtonSurface(
  variant: ButtonVariant,
  ref?: Ref<HTMLElement>,
  {
    loading = false,
    useGhostPressDistance = false,
    interactionTarget,
  }: {
    loading?: boolean;
    useGhostPressDistance?: boolean;
    interactionTarget?: (host: HTMLElement) => HTMLElement;
  } = {},
) {
  const { behavior, surface, colors } = useContext(ButtonSettingsContext);
  const primary = variant === "primary";
  const surfaceOptions = useMemo(
    () => ({
      color: buttonColors(colors)[variant],
      ...(primary && { surfaceContactShade: 0.4 }),
      ...surface,
      pointerGlow: true,
      wallLight: loading,
    }),
    [variant, primary, surface, colors, loading],
  );
  const flat = variant === "ghost";
  const rest = loading ? -5 : flat ? null : behavior.height;
  return useCeramicControl(rest, ref, {
    hoverOffset: flat ? undefined : behavior.hoverLift,
    pressDistance:
      flat || useGhostPressDistance
        ? behavior.ghostPress
        : behavior.press,
    // A mounted ghost can switch to a raised variant without rebinding.
    maxElevation: Math.max(
      0,
      behavior.height + Math.max(0, behavior.hoverLift),
    ),
    interactionTarget,
    duration: behavior.duration,
    surface: surfaceOptions,
  });
}

export function Button({
  variant = "primary",
  size,
  ...props
}: ComponentProps<typeof Action> & {
  variant?: ButtonVariant;
  size?: TextSize | "icon" | "icon-xs" | "icon-sm" | "icon-lg";
}) {
  const group = useContext(GroupContext);
  const face = useButtonSurface(variant, props.ref);
  // A trigger rendering a Button has already bound its material to this host.
  return (
    <Action
      {...props}
      disabled={group.disabled || props.disabled}
      {...("data-oyn-face" in props
        ? undefined
        : {
            ...face,
            "data-oyn-button": variant,
            "data-oyn-size": size ?? group.size ?? "default",
          })}
    />
  );
}

export function ButtonGroup({
  orientation = "horizontal",
  slideToPress = false,
  size,
  disabled,
  ...props
}: ComponentProps<"div"> &
  GroupDefaults & {
    orientation?: "horizontal" | "vertical";
    slideToPress?: boolean;
  }) {
  const defaults = useMemo(() => ({ size, disabled }), [size, disabled]);
  const tracking = useRef<number | null>(null);
  const released = useRef<HTMLButtonElement | null | undefined>(undefined);
  function memberAt(event: PointerEvent<HTMLDivElement>) {
    const group = event.currentTarget;
    const hit = group.ownerDocument.elementFromPoint(
      event.clientX,
      event.clientY,
    );
    const button = hit?.closest<HTMLButtonElement>("button[data-oyn-button]");
    return button?.parentElement === group &&
      !button.matches(":disabled, [aria-disabled=true], [aria-haspopup]")
      ? button
      : null;
  }
  const touch = slideToPress
    ? {
        onPointerDown(event: PointerEvent<HTMLDivElement>) {
          if (event.pointerType !== "touch" || !event.isPrimary) return;
          const member = memberAt(event);
          if (!member) return;
          released.current = undefined;
          tracking.current = event.pointerId;
          member.setPointerCapture(event.pointerId);
        },
        onPointerMove(event: PointerEvent<HTMLDivElement>) {
          if (tracking.current !== event.pointerId) return;
          const target = memberAt(event) ?? event.currentTarget;
          if (!target.hasPointerCapture(event.pointerId))
            target.setPointerCapture(event.pointerId);
        },
        onPointerUp(event: PointerEvent<HTMLDivElement>) {
          if (tracking.current !== event.pointerId) return;
          released.current = memberAt(event);
          tracking.current = null;
        },
        onPointerCancel(event: PointerEvent<HTMLDivElement>) {
          if (tracking.current === event.pointerId) tracking.current = null;
        },
        onTouchEnd(event: TouchEvent<HTMLDivElement>) {
          const member = released.current;
          if (member === undefined) return;
          released.current = undefined;
          // Browsers suppress clicks after a slide. Consume the compatibility
          // click for this gesture and activate its final button exactly once.
          event.preventDefault();
          member?.focus({ preventScroll: true });
          member?.click();
        },
      }
    : {};
  return (
    <GroupContext.Provider value={defaults}>
      <div
        {...mergeProps(touch, props)}
        data-oyn-slide={slideToPress || undefined}
        role="group"
        aria-disabled={disabled || props["aria-disabled"]}
        data-oyn-button-group={orientation}
      />
    </GroupContext.Provider>
  );
}
