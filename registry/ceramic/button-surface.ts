"use client";

import { createContext, useContext, type CSSProperties, type Ref } from "react";
import { ceramic, useMaterial, type CeramicOptions } from "@oyn/react";
import { loadingCeramic } from "./loading-ceramic";
import "./colors.css";
import "./button-surface.css";
import preset from "./button-preset";
import { useHostRef } from "./use-host-ref";

export type ButtonVariant = keyof typeof preset.variants;
type Heights = typeof preset.defaults;
type Finish = Omit<CeramicOptions, "maxElevation" | "wallLight">;
type VariantSettings = Partial<Heights> & Pick<Finish, "shadowStrength">;

type ButtonSettings = {
  heights: Heights;
  surface: Finish;
  variants?: Partial<Record<ButtonVariant, VariantSettings>>;
};

export const ButtonPresetContext = createContext<ButtonSettings>({
  heights: preset.defaults,
  surface: {},
  variants: preset.variants,
});

export function useButtonSurface(
  variant: ButtonVariant,
  ref?: Ref<HTMLElement>,
  { loading = false } = {},
) {
  const { heights, surface, variants } = useContext(ButtonPresetContext);
  const { shadowStrength = surface.shadowStrength, ...overrides } =
    variants?.[variant] ?? {};
  const { restHeight, hoverHeight, pressedHeight, duration, pressDuration } = {
    ...heights,
    ...overrides,
  };
  const maxElevation = Math.max(0, restHeight, hoverHeight, pressedHeight);
  const bind = useMaterial({
    material: loading ? loadingCeramic : ceramic,
    props: { ...surface, shadowStrength, maxElevation, wallLight: loading },
  });
  return {
    ref: useHostRef(bind, ref),
    "data-oyn-control": "",
    "data-oyn-loading": loading || undefined,
    style: {
      "--oyn-rest": restHeight + "px",
      "--oyn-hover": hoverHeight + "px",
      "--oyn-press": pressedHeight + "px",
      "--oyn-duration": duration + "ms",
      "--oyn-press-duration": pressDuration + "ms",
    } as CSSProperties,
  } as const;
}
