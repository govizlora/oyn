"use client";

import type { ReactElement, ReactNode } from "react";
import {
  Tooltip as Root,
  TooltipContent,
  TooltipTrigger,
  type TooltipProps,
} from "@ui-sdk/react/tooltip";
import { Card } from "./card";
import { CardPresetContext } from "./card-context";
import { cardPreset } from "./card-preset";
import "./tooltip.css";

const tooltipPreset = {
  ...cardPreset,
  restHeight: 18,
  shadowStrength: 0.4,
  shadowLightSize: 128,
};

export function Tooltip({
  children,
  content,
  ...props
}: TooltipProps & { children: ReactElement; content: ReactNode }) {
  return (
    <Root {...props}>
      <TooltipTrigger render={children} />
      <CardPresetContext value={tooltipPreset}>
        <TooltipContent render={<Card />} data-oyn-tooltip="" sideOffset={8}>
          {content}
        </TooltipContent>
      </CardPresetContext>
    </Root>
  );
}
