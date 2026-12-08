import { CeramicFactoryContext } from "../../registry/ceramic/ceramic-control";
import { createCeramicMaterial as createCeramicLegacy } from "./ceramic-legacy/ceramic/material";
import material from "./ceramic-legacy/ceramic/defaults.json" with { type: "json" };
import button from "./ceramic-legacy/button-defaults.json";
import { SurfaceLab } from "./surface-lab";

const { elevation, ...surface } = material;
const defaults = { ...button, surface };

export function LegacyLab() {
  return (
    <CeramicFactoryContext value={createCeramicLegacy}>
      <SurfaceLab defaults={defaults} legacy />
    </CeramicFactoryContext>
  );
}
