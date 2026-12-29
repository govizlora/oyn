"use client";

import type { ComponentProps } from "react";
import { useMaterial } from "@oyn/react";
import { useHostRef } from "./use-host-ref";
import { keycap } from "./keycap";
import "./colors.css";
import "./kbd.css";

export function Kbd({ ref, ...props }: ComponentProps<"kbd">) {
  const surface = useMaterial({
    material: keycap,
    props: {
      raisedDirectionalShading: 4,
      shadowLightHeight: 200,
      shadowLightSize: 160,
      shadowDistanceLimit: 232,
      shadowStrength: 0.16,
    },
  });
  return <kbd {...props} ref={useHostRef(surface, ref)} data-oyn-kbd="" />;
}
