import { Link as TextLink } from "@/components/ui/oyn/link";
import { RecessedCode } from "../../../../code-block";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/oyn/button";
import { catalog, componentsIndex } from "../../../../catalog";
import { pageMeta } from "../../../../meta";
import {
  ComponentExample,
  InstallCommand,
} from "../../../../component-example";
export const dynamicParams = false;
export function generateStaticParams() {
  return catalog.getPages().map((page) => ({ slug: page.slugs[0] }));
}
async function readPage(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  return catalog.getPage([slug]) ?? notFound();
}
export async function generateMetadata({
  params,
}: PageProps<"/components/[slug]">) {
  const page = await readPage(params);
  return pageMeta(
    page.data.title + " · oyn Components",
    page.data.description ?? "",
    page.url + "/",
  );
}
export default async function ComponentPage({
  params,
}: PageProps<"/components/[slug]">) {
  const page = await readPage(params);
  const Content = page.data.body;
  const index = componentsIndex.findIndex(
    (item) => item.slug === page.slugs[0],
  );
  const previous = componentsIndex[index - 1];
  const next = componentsIndex[index + 1];
  return (
    <>
      <h1>{page.data.title}</h1>
      <p>{page.data.description}</p>
      <nav className="section-links" aria-label="On this page">
        {page.data.toc.map(({ title, url }) => (
          <Button key={url} size="sm" render={<a href={url} />}>
            {title} ↓
          </Button>
        ))}
      </nav>
      <Content
        components={{
          ComponentExample,
          InstallCommand,
          pre: RecessedCode,
          a: TextLink,
        }}
      />
      <nav aria-label="Adjacent components" className="docs-links">
        {previous && (
          <Button render={<Link href={previous.href} />}>
            ← {previous.title}
          </Button>
        )}
        {next && (
          <Button render={<Link href={next.href} />}>{next.title} →</Button>
        )}
      </nav>
    </>
  );
}
