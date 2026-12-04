import { readFile, rename, writeFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { validSettings } from "../../../button-settings";

let saving = false;

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development")
    return new Response(null, { status: 404 });
  const host = req.headers.get("host") ?? "";
  if (
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
    req.headers.get("origin") !== "http://" + host
  )
    return new Response(null, { status: 403 });
  const settings: unknown = await req.json().catch(() => null);
  if (!validSettings(settings)) return new Response(null, { status: 400 });
  if (saving) return new Response(null, { status: 409 });
  saving = true;
  const root = resolve(process.cwd(), "../..");
  const paths = [
    resolve(root, "packages/materials/src/ceramic/defaults.json"),
    resolve(root, "registry/ceramic/button-defaults.json"),
    resolve(root, "packages/materials/dist/ceramic/defaults.json"),
  ];
  const staged = paths.map((path) => path + "." + randomUUID());
  let committed = 0;
  let previous: string[] = [];
  try {
    previous = await Promise.all(paths.map((path) => readFile(path, "utf8")));
    const material = { ...JSON.parse(previous[0]), ...settings.finish };
    const button = {
      behavior: settings.behavior,
      primaryFinish: settings.primaryFinish,
    };
    const values = [material, button, material];
    for (const [index, path] of staged.entries())
      await writeFile(path, JSON.stringify(values[index], null, 2) + "\n");
    for (const [index, path] of paths.entries()) {
      await rename(staged[index], path);
      committed++;
    }
    return new Response(null, { status: 204 });
  } catch {
    for (let index = 0; index < committed; index++)
      await writeFile(paths[index], previous[index]);
    return new Response(null, { status: 500 });
  } finally {
    saving = false;
    await Promise.all(staged.map((path) => rm(path, { force: true })));
  }
}
