import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { origin } from "./meta";
import { HighlightedCode } from "./highlighted-code";
import { ExampleTabs, InstallCommandPicker } from "./example-controls";

export async function readExampleSource(file: string) {
  const source = await readFile(join(process.cwd(), file), "utf8");
  return source
    .trimEnd()
    .replace(/^["']use client["'];?\s*/, "")
    .replaceAll(/(from\s+["'])@registry\/ceramic\//g, "$1./components/ui/oyn/");
}

export async function ComponentExample({
  name,
  title,
}: {
  name: string;
  title?: string;
}) {
  const [{ default: Demo }, source] = await Promise.all([
    import(`./examples/${name}.tsx`),
    readExampleSource(`examples/${name}.tsx`),
  ]);
  return (
    <ExampleTabs
      label={name.replaceAll("-", " ") + " example"}
      title={title}
      source={source}
      code={<HighlightedCode lang="tsx">{source}</HighlightedCode>}
    >
      <Demo />
    </ExampleTabs>
  );
}

export function InstallCommand({ item }: { item: string | string[] }) {
  const urls = [item]
    .flat()
    .map((name) => `${origin}/r/${name}.json`)
    .join(" ");
  const runners = {
    npm: "npx",
    pnpm: "pnpm dlx",
    yarn: "yarn dlx",
    bun: "bunx",
  };
  const commands = Object.entries(runners).map(([name, runner]) => ({
    name,
    code: (
      <HighlightedCode lang="bash">{`${runner} shadcn@latest add ${urls}`}</HighlightedCode>
    ),
  }));
  return <InstallCommandPicker commands={commands} />;
}
