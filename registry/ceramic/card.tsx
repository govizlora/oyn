"use client";

import { ceramic, useMaterial } from "@oyn/react";
import type { ComponentProps } from "react";
import { useCardPreset } from "./card-preset";
import "./card.css";

export function Card({ children, className }: Pick<ComponentProps<"div">, "children" | "className">) {
  const preset = useCardPreset();
  const ref = useMaterial({ material: ceramic, props: preset });
  return <div ref={ref} className={className} data-oyn-card="">{children}</div>;
}
