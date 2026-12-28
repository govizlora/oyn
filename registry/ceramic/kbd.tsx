"use client";

import type { ComponentProps } from "react";
import { ceramic, useMaterial } from "@oyn/react";
import { useHostRef } from "./use-host-ref";
import "./colors.css";
import "./kbd.css";

export function Kbd({ ref, ...props }: ComponentProps<"kbd">) {
  const surface = useMaterial({
    material: ceramic,
    props: { maxElevation: 8, rim: 3 },
  });
  return <kbd {...props} ref={useHostRef(surface, ref)} data-oyn-kbd="" />;
}
