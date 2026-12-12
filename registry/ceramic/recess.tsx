"use client";

import type { ComponentProps } from "react";
import { ceramic, useMaterial } from "@oyn/react";
import { useHostRef } from "./use-host-ref";
import "./recess.css";

export function Recess({ ref, ...props }: ComponentProps<"div">) {
  const bind = useMaterial({ material: ceramic });
  return <div {...props} ref={useHostRef(bind, ref)} data-oyn-recess="" />;
}
