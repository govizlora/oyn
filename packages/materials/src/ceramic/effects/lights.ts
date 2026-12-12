export const lightsWGSL = /* wgsl */ `
struct CeramicLamps {
  key: vec3f,
  edge: vec3f,
  angular: vec3f,
  power: f32,
  room: f32,
  keyScale: f32,
}

// Resolve the emitters once per point, outside the normal integration loop.
// The key core and halo share a direction. The edge diffuser has its own height.
fn ceramicLamps(offset: vec2f, heights: vec2f, radii: vec3f,
                power: f32, room: f32, keyScale: f32) -> CeramicLamps {
  let key = vec3f(offset, max(heights.x, 0.0001f));
  let edge = vec3f(offset, max(heights.y, 0.0001f));
  let distance2 = vec2f(dot(key, key), dot(edge, edge));
  let radius2 = radii * radii;
  let angular = radius2 / (distance2.xxy + radius2);
  return CeramicLamps(key * inverseSqrt(distance2.x), edge * inverseSqrt(distance2.y),
                      angular, power, room, keyScale);
}

fn reflectedStudio(n: vec3f, lamps: CeramicLamps, crossVariance: f32) -> f32 {
  let ray = reflect(vec3f(0, 0, -1), n);
  let angular = lamps.angular;
  let keyDelta = ray - lamps.key;
  let edgeDelta = ray - lamps.edge;
  let separation = 0.5f * vec3f(vec2f(dot(keyDelta, keyDelta)), dot(edgeDelta, edgeDelta));

  // Filter all three emitters together along the tangent and across the bevel.
  let tangent = vec2f(-n.y, n.x);
  let projection = vec2f(dot(keyDelta.xy, tangent), dot(edgeDelta.xy, tangent));
  let parallel = 0.5f * projection * projection / max(dot(tangent, tangent), 0.00000001f);
  let width = angular + 0.002f;
  let filteredWidth = width + crossVariance;
  let image = exp(-parallel.xxy / width - (separation - parallel.xxy) / filteredWidth)
              * angular * inverseSqrt(width * filteredWidth);

  let key = 25.0f * lamps.power * lamps.keyScale * dot(vec2f(0.84f, 0.16f), image.xy)
            * select(0.0f, 1.0f, dot(n, lamps.key) > 0.0f);

  // A vertical diffuser projects to zero area when viewed straight down.
  let dz = ray.z - lamps.edge.z;
  let edgeImage = length(ray.xy) * image.z * exp(-3.0f * dz * dz);
  let extent = max(sqrt(angular.z), 0.0001f);
  let exposed = smoothstep(-extent, extent, dot(n, lamps.edge));
  let edge = 14.0f * lamps.power * edgeImage * (1.0f - lamps.edge.z * lamps.edge.z)
             * sqrt(angular.z) * exposed;

  let horizon = exp(-3.6f * ray.z * ray.z);
  let room = 1.65f * horizon * lamps.room;
  return key + edge + room;
}
`;
