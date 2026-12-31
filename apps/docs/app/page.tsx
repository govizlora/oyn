import { Button } from "@registry/ceramic/button";
import Link from "next/link";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { InstallCommand } from "@/component-example";
import { ComponentSamples } from "@/component-samples";
import { profiles, repositoryUrl } from "@/project-profiles";
import { Recorder } from "@/recorder";
import { origin, pageMeta, previewImage } from "@/meta";
export const metadata = pageMeta(
  "OYN — React UI Components with Real-Time Materials, Lighting and Shadows",
  "OYN is an open-source WebGPU UI library for React and HTML. Try the field recorder to see real-time materials, lighting and shadows in action.",
  "/",
);
export default async function Home() {
  const markup = await readFile(
    resolve(process.cwd(), "recorder/instrument.html"),
    "utf8",
  );
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "OYN",
            url: origin,
            mainEntity: {
              "@type": "SoftwareSourceCode",
              name: "OYN",
              url: origin,
              "@id": `${origin}/#oyn`,
              description: metadata.description,
              codeRepository: repositoryUrl,
              license: `${repositoryUrl}/blob/main/LICENSE`,
              codeSampleType: "Library",
              programmingLanguage: ["TypeScript", "WGSL"],
              subjectOf: [`${origin}/docs/`, `${origin}/components/`].map(
                (url) => ({ "@type": "WebPage", url }),
              ),
              runtimePlatform: "Web browser",
              image: previewImage.url,
            },
          }).replace(/</g, "\\u003c"),
        }}
      />
      <main className="home-page">
        <h1 className="home-wordmark">
          <span className="visually-hidden">oyn</span>
        </h1>
        <p className="home-tagline">UI you can feel.</p>
        <p className="home-intro">
          Move your pointer to shift the light, or press record to make a take.
        </p>
        <Recorder markup={markup} />
        <div className="home-actions">
          <Button variant="primary" render={<Link href="/docs/" />}>
            Get started →
          </Button>
          <Button render={<Link href="/docs/#existing" />}>
            Use with existing UI
          </Button>
        </div>
        <ComponentSamples install={<InstallCommand item="tabs" />} />
        <footer>
          <nav aria-label="Follow oyn" className="follow-links">
            {profiles.map(({ name, href, label, path }) => (
              <Button
                key={name}
                size="icon-lg"
                render={
                  <a href={href} target="_blank" rel="noopener noreferrer" />
                }
                aria-label={label}
                className="follow-link"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  className="follow-icon"
                >
                  <path d={path} />
                </svg>
              </Button>
            ))}
          </nav>
        </footer>
      </main>
    </>
  );
}
