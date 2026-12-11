"use client";

import {
  createContext,
  useContext,
  type CSSProperties,
  type ComponentProps,
} from "react";
import { ceramic, useMaterial, type CeramicOptions } from "@oyn/react";
import { cardPreset } from "./card-preset";
import { useHostRef } from "./use-host-ref";
import "./colors.css";
import "./card.css";

export type CardSettings = CeramicOptions & { restHeight?: number };
export const CardPresetContext = createContext<CardSettings>(cardPreset);

export function Card({ ref, ...props }: ComponentProps<"div">) {
  const { restHeight, ...finish } = useContext(CardPresetContext);
  const surface = useMaterial({
    material: ceramic,
    props: {
      ...finish,
      maxElevation: finish.maxElevation ?? Math.max(0, restHeight ?? 0),
    },
  });
  const style = {
    "--oyn-card-rest": restHeight === undefined ? undefined : restHeight + "px",
    ...props.style,
  } as CSSProperties;
  return (
    <div
      {...props}
      style={style}
      ref={useHostRef(surface, ref)}
      data-oyn-card=""
    />
  );
}
