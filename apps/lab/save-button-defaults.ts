import { readFile, rename, writeFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { json } from "node:stream/consumers";
import type { IncomingMessage } from "node:http";
import { validSettings } from "./button-settings";

const saving = new Set<string>();

export async function saveButtonDefaults(req: IncomingMessage, root: string) {
  if (req.method !== "POST") return 405;
  const host = req.headers.host ?? "";
  if (
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
    req.headers.origin !== "http://" + host
  )
    return 403;
  const settings: unknown = await json(req).catch(() => null);
  const target = new URL(req.url ?? "/", "http://" + host).searchParams.get("material") ?? "ceramic";
  if (target !== "ceramic" && target !== "legacy") return 400;
  if (!validSettings(settings, target === "legacy")) return 400;
  if (saving.has(target)) return 409;
  saving.add(target);
  const paths = target === "legacy" ? [
    resolve(root, "apps/lab/ceramic-legacy/ceramic/defaults.json"),
    resolve(root, "apps/lab/ceramic-legacy/button-defaults.json"),
  ] : [
    resolve(root, "packages/materials/src/ceramic/defaults.json"),
    resolve(root, "registry/ceramic/button-defaults.json"),
  ];
  const staged = paths.map((path) => path + "." + randomUUID());
  let committed = 0;
  let previous: string[] = [];
  try {
    previous = await Promise.all(paths.map((path) => readFile(path, "utf8")));
    const material = { ...JSON.parse(previous[0]), ...settings.surface };
    const button = {
      behavior: settings.behavior,
      colors: settings.colors,
    };
    const values = [material, button];
    for (const [index, path] of staged.entries())
      await writeFile(path, JSON.stringify(values[index], null, 2) + "\n");
    for (const [index, path] of paths.entries()) {
      await rename(staged[index], path);
      committed++;
    }
    return 204;
  } catch {
    for (let index = 0; index < committed; index++)
      await writeFile(paths[index], previous[index]);
    return 500;
  } finally {
    saving.delete(target);
    await Promise.all(staged.map((path) => rm(path, { force: true })));
  }
}
