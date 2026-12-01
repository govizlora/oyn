import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { HighlightedCode } from "../highlighted-code";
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
  const markup = await readFile(resolve(process.cwd(), "../atelier/instrument.html"), "utf8");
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
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center box-border px-3 pt-10 pb-12 sm:px-8">
        <h1 className="m-0 aspect-[1388.626/448] w-[clamp(7rem,16vw,11rem)] bg-current mask-[url(/oyn.svg)] mask-contain mask-center mask-no-repeat">
          <span className="sr-only">oyn</span>
        </h1>
        <p className="mt-4 mb-12 text-center text-[clamp(1.25rem,2.6vw,2rem)]">
          UI you can feel.
        </p>
        <p className="home-prose home-intro">
          This is a working recorder. Your UI can look like this, too.
        </p>
        <Recorder markup={markup} />
        <p className="home-prose">
          It works with any project. To use it, just remove the element’s{" "}
          <del className="css-property">background</del> and{" "}
          <del className="css-property">border</del>, add any <span className="brand-name">oyn</span> material, and see the magic.
        </p>
        <ComponentSamples code={<HighlightedCode lang="bash">{'echo "Hello, world!"'}</HighlightedCode>} />
        <footer className="text-center">
          <div className="sample-ending">
            <p className="m-0">More coming.</p>
            <p className="m-0 mt-2 whitespace-nowrap">Follow us <span aria-hidden="true">↓</span></p>
          </div>
          <nav aria-label="Follow oyn" className="flex justify-center gap-5">
            {profiles.map(({ name, href, label, path }) => (
              <a key={name} href={href} aria-label={label} className="grid size-16 place-items-center text-inherit">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-12"><path d={path} /></svg>
              </a>
            ))}
          </nav>
        </footer>
      </main>
    </>
  );
}
