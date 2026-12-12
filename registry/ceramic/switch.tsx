"use client";

import type { ComponentProps } from "react";
import { ceramic, useMaterial } from "@oyn/react";
import "./colors.css";
import "./switch.css";

export function Switch(props: Omit<ComponentProps<"input">, "type" | "role">) {
  const track = useMaterial({ material: ceramic });
  const thumb = useMaterial({ material: ceramic, props: { maxElevation: 8 } });
  return (
    <span data-oyn-switch="">
      <input
        {...props}
        type="checkbox"
        role="switch"
        data-oyn-switch-input=""
      />
      <span ref={track} data-oyn-switch-track="" aria-hidden="true">
        <span ref={thumb} data-oyn-switch-thumb="" />
      </span>
    </span>
  );
}
