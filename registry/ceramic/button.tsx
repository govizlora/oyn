"use client";

import "./oyn-button.css";
import { createContext, useContext, useMemo, type ComponentProps } from "react";
import { Button as Action } from "@ui-sdk/react/button";
import { useCeramicControl } from "./ceramic-control";

import type { CeramicOptions } from "@oyn/materials";
import defaults from "./button-defaults.json";

export * from "@ui-sdk/react/button";

type ButtonSettings = typeof defaults & {
  finish?: Omit<CeramicOptions, "elevation" | "maxElevation">;
};
export const ButtonSettingsContext = createContext<ButtonSettings>(defaults);

export function Button({
  variant = "primary",
  size = "default",
  ...props
}: ComponentProps<typeof Action> & {
  variant?: "primary" | "secondary" | "ghost" | "destructive" | "link";
  size?:
    "default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg";
}) {
  const { behavior, primaryFinish, finish } = useContext(ButtonSettingsContext);
  const primary = variant === "primary";
  const surfaceFinish = useMemo(
    () => ({
      ...(primary && { lighting: "glossy" as const }),
      ...finish,
      ...(primary && primaryFinish),
      pointerGlow: true,
    }),
    [primary, finish, primaryFinish],
  );
  const pressed = props["aria-pressed"];
  const flat = variant === "ghost" || variant === "link";
  const selected = pressed === true || pressed === "true";
  const rest = flat
    ? selected
      ? behavior.ghostSelectedHeight
      : null
    : selected
      ? behavior.height * behavior.selectedRatio
      : behavior.height;
  const face = useCeramicControl(rest, props.ref, {
    hoverOffset: flat ? undefined : behavior.hoverLift,
    pressElevation: flat ? behavior.ghostPressedHeight : behavior.pressedHeight,
    // A mounted ghost can switch to a raised variant without rebinding.
    maxElevation: Math.max(
      behavior.pressedHeight,
      behavior.height + behavior.hoverLift,
    ),
    duration: behavior.duration,
    finish: surfaceFinish,
  });
  // A trigger rendering a Button has already bound its material to this host.
  return (
    <Action
      {...props}
      {...("data-oyn-face" in props
        ? undefined
        : { ...face, "data-oyn-button": variant, "data-oyn-size": size })}
    />
  );
}
