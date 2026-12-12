import assert from "node:assert/strict";
import { ceramicDefaults, createCeramicMaterial } from "../packages/materials/dist/ceramic/index.js";
import { shadowBounds } from "../packages/materials/dist/ceramic/bounds.js";

const material = createCeramicMaterial({ maxElevation: 16 });
const padding = material.measurePadding(100, 40);
const largerLimit = createCeramicMaterial({ maxElevation: 16, shadowDistanceLimit: 960 });
assert.equal(largerLimit.parameters.get(32), 960);
const largerPadding = largerLimit.measurePadding(100, 40);
assert.ok(largerPadding.x > padding.x && largerPadding.y > padding.y);
for (const shadowLightHeight of [0, 15, 16, 17, 1000]) {
  const surface = createCeramicMaterial({ maxElevation: 16, shadowLightHeight, shadowDistanceLimit: 0, lightZ: 0 });
  assert.ok(Object.values(surface.measurePadding(100, 40)).every(Number.isFinite));
}
assert.deepEqual(shadowBounds(100, 40, 0), { x: 2, y: 2 });
assert.throws(() => createCeramicMaterial({ maxElevation: -1 }));
// An unshadowed edge still has AO at cast strength 1. Padding must never remove
// that budget based on a global strength rather than local projected coverage.
for (const height of [0.001, 0.1, 0.5, 1, 2, 8, 32]) {
  const settings = { ...ceramicDefaults, shadowLightHeight: 480, shadowLightSize: 0, shadowStrength: 0, contactShadowStrength: 1 };
  const aoOnly = shadowBounds(100, 40, height, settings);
  const combined = shadowBounds(100, 40, height, { ...settings, shadowStrength: 1 });
  assert.ok(combined.x >= aoOnly.x && combined.y >= aoOnly.y);
}
console.log(
  "PASS: Ceramic shadow bounds and padding budgets.",
);
