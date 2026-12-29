import { readExampleSource } from "@/component-example";
import { HighlightedCode } from "@/highlighted-code";
import { RecessedCode } from "@/code-block";

export function Snippet({
  children,
  lang = "tsx",
}: {
  children: string;
  lang?: "tsx" | "bash" | "css" | "json";
}) {
  return (
    <RecessedCode>
      <HighlightedCode lang={lang}>{children}</HighlightedCode>
    </RecessedCode>
  );
}

export async function Source({ file }: { file: string }) {
  return (
    <Snippet lang={file.endsWith(".css") ? "css" : "tsx"}>
      {await readExampleSource(file)}
    </Snippet>
  );
}
