"use client";

import type { ComponentProps } from "react";
import { ceramic, useMaterial } from "@oyn/react";
import { useHostRef } from "./use-host-ref";
import "./colors.css";
import "./badge.css";

export function Badge({ ref, ...props }: ComponentProps<"span">) {
  const surface = useMaterial({
    material: ceramic,
    props: { maxElevation: 3, rim: 3 },
  });
  return <span {...props} ref={useHostRef(surface, ref)} data-oyn-badge="" />;
}
