import { createContext } from "react";
import type { CardSettings } from "./card";
import { cardPreset } from "./card-preset";

export const CardPresetContext = createContext<CardSettings>(cardPreset);
