import { loader } from "fumadocs-core/source";
import { defineDocs } from "fumadocs-mdx/macro";

const components = defineDocs({
  dir: "content/components",
  docs: { async: false },
});

export const catalog = loader({
  baseUrl: "/components",
  source: components.toFumadocsSource(),
});

export const componentsIndex = catalog
  .getPages()
  .map(({ url, slugs, data }) => ({
    href: url + "/",
    slug: slugs[0],
    title: data.title,
  }))
  .sort((a, b) => a.title.localeCompare(b.title, "en"));
