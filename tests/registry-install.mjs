import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { API } from "typescript/sync";
import registry from "../registry.json" with { type: "json" };

const api = new API();
const address = (name) => new URL(`/r/${name}.json`, registry.homepage).href;
const items = new Map(registry.items.map((item) => [address(item.name), item]));
function packageName(spec) {
  const version = spec.lastIndexOf("@");
  return version > 0 ? spec.slice(0, version) : spec;
}

const owners = new Map();
for (const item of items.values()) {
  for (const { target } of item.files) {
    assert.ok(
      !owners.has(target),
      `${target} is shipped by both ${owners.get(target)} and ${item.name}`,
    );
    owners.set(target, item.name);
  }
}

function installation(url, stack = []) {
  assert.ok(
    !stack.includes(url),
    `Registry dependency cycle: ${[...stack, url].join(" -> ")}`,
  );
  const item = items.get(url);
  assert.ok(item, `Missing registry item: ${url}`);
  return new Set([
    item,
    ...(item.registryDependencies ?? []).flatMap((dep) => [
      ...installation(dep, [...stack, url]),
    ]),
  ]);
}

for (const [url, item] of items) {
  const installed = [...installation(url)];
  const targets = new Set(
    installed.flatMap((item) => item.files.map((file) => file.target)),
  );
  const packages = new Set([
    "react",
    ...installed.flatMap((item) => item.dependencies ?? []).map(packageName),
  ]);
  for (const file of item.files) {
    const source = readFileSync(
      new URL("../" + file.path, import.meta.url),
      "utf8",
    );
    if (!/\.tsx?$/.test(file.path)) continue;
    const { sourceFile } = api.createSourceFile(file.path, source);
    for (const { text: fileName } of sourceFile.imports) {
      if (fileName.startsWith(".")) {
        const base = posix.join(posix.dirname(file.target), fileName);
        assert.ok(
          ["", ".ts", ".tsx"].some((ext) => targets.has(base + ext)),
          `Installing ${item.name} leaves ${file.target} without ${fileName}`,
        );
      } else {
        const pkg = fileName
          .split("/")
          .slice(0, fileName.startsWith("@") ? 2 : 1)
          .join("/");
        assert.ok(
          packages.has(pkg),
          `Installing ${item.name} leaves ${file.target} without ${pkg}`,
        );
      }
    }
  }
}
api.close();
console.log(
  `PASS: all ${items.size} registry entries supply their imports; each install target has one owner.`,
);
