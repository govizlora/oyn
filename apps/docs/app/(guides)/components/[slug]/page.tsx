import { Link as TextLink } from "@registry/ceramic/link";
import { Snippet } from "@/guide-code";
import { RecessedCode } from "@/code-block";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@registry/ceramic/button";
import { catalog, componentsIndex } from "@/catalog";
import { pageMeta } from "@/meta";
import { ComponentExample, InstallCommand } from "@/component-example";
function ComponentInstall({ item }: { item: string | string[] }) {
  return (
    <>
      <InstallCommand item={item} />
      {item !== "link" && (
        <details>
          <summary>
            First time using OYN? Wrap your app in <code>OynProvider</code>{" "}
            once.
          </summary>
          <Snippet>{`import { OynProvider } from "@oyn/react";

<OynProvider>
  <App />
</OynProvider>`}</Snippet>
          <TextLink href="/docs/#sdk-render">See the full setup</TextLink>
        </details>
      )}
    </>
  );
}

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
    `React ${page.data.title} — OYN Components`,
    [
      page.data.description,
      "Try the live example and copy the React source.",
    ].join(" "),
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
          InstallCommand: ComponentInstall,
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
