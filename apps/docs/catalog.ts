import { loader } from "fumadocs-core/source";
import { components } from "./.source/server";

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
