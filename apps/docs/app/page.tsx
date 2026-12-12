import { Button } from "@/components/ui/oyn/button";
import Link from "next/link";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { InstallCommand } from "../component-example";
import { ComponentSamples } from "../component-samples";
import { profiles } from "../project-profiles";
import { Recorder } from "../recorder";
import { pageMeta } from "../meta";
export const metadata = pageMeta(
  "oyn — Native HTML UI with GPU-rendered materials",
  "oyn brings WebGPU materials to native HTML elements. The DOM handles layout and interaction while WebGPU renders the surfaces.",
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
            "@type": "SoftwareSourceCode",
            name: "oyn",
            url: "https://oyn.dev/",
            description: metadata.description,
            codeRepository: "https://github.com/govizlora/oyn",
            programmingLanguage: "TypeScript",
            runtimePlatform: "Web browser",
            image: "https://oyn.dev/oyn-preview.png?v=reflections",
          }),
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
        <footer className="home-footer">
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
