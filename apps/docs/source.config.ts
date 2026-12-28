import { defineConfig } from "fumadocs-mdx/config";
import { highlightOptions } from "./highlight-options";

export default defineConfig({
  mdxOptions: { rehypeCodeOptions: highlightOptions },
});
