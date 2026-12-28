import { createContext } from "react";
import type { SurfaceInputs } from "@oyn/core";

export const SiteInputs = createContext<SurfaceInputs | undefined>(undefined);
