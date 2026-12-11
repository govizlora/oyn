"use client";

import "./colors.css";
import "./button.css";
import { useContext, type ComponentProps } from "react";
import { mergeProps } from "@ui-sdk/react/primitive";
import { Button as Action } from "@ui-sdk/react/button";
import { ButtonGroupContext, type TextSize } from "./button-group-context";
import { useButtonSurface, type ButtonVariant } from "./button-surface";

export * from "@ui-sdk/react/button";
export { useButtonSurface };

export function Button({
  variant = "secondary",
  size,
  ...props
}: ComponentProps<typeof Action> & {
  variant?: ButtonVariant;
  size?: TextSize | "icon" | "icon-xs" | "icon-sm" | "icon-lg";
}) {
  const group = useContext(ButtonGroupContext);
  const face = useButtonSurface(variant, props.ref);
  // A trigger rendering a Button has already bound its material to this host.
  return (
    <Action
      {...props}
      disabled={group.disabled || props.disabled}
      {...("data-oyn-control" in props
        ? undefined
        : {
            ...face,
            ...mergeProps({ style: face.style }, { style: props.style }),
            "data-oyn-button": variant,
            "data-oyn-size": size ?? group.size ?? "default",
          })}
    />
  );
}
