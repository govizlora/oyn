import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { CeramicButton } from "../../quick-start-preview";
import { HighlightedCode } from "../../highlighted-code";
import { RecessedCode } from "../../code-block";
import { Article } from "../../article";
import { pageMeta } from "../../meta";
export const metadata = pageMeta(
  "Getting started · oyn Docs",
  "Apply a WebGPU material to a native HTML control with React.",
  "/docs/",
);
export default async function Docs() {
  const example = await readFile(resolve(process.cwd(), "quick-start.tsx"), "utf8");
  const css = await readFile(resolve(process.cwd(), "quick-start.css"), "utf8");
  return (
    <Article>
      <h1>Getting started</h1>
      <p>
        Give a native HTML button a ceramic surface. Click it to press the surface
        in; click again to raise it.
      </p>
      <div className="my-6"><CeramicButton /></div>
      <h2>1. Install <span className="brand-name">oyn</span></h2>
      <p>In a React 19 project, install the React package. It includes access to the renderer and materials.</p>
      <RecessedCode>
        <HighlightedCode lang="bash">npm install @oyn/react</HighlightedCode>
      </RecessedCode>
      <h2>2. Render the button</h2>
      <p>Use this as your app component. If your app already has an <code>OynProvider</code>, add just the button inside it.</p>
      <RecessedCode><HighlightedCode lang="tsx">{example.trimEnd()}</HighlightedCode></RecessedCode>
      <p><code>quick-start.css</code></p>
      <RecessedCode><HighlightedCode lang="css">{css.trimEnd()}</HighlightedCode></RecessedCode>
      <h2>How it works</h2>
      <ul>
        <li><code>OynProvider</code> starts a renderer shared by the controls inside it.</li>
        <li><code>useMaterial</code> returns a ref. Putting it on the native button tells <span className="brand-name">oyn</span> where to draw <code>ceramic</code>.</li>
        <li><code>elevation</code> sets the surface height: 8 raises the button, −3 recesses it.</li>
        <li>The button keeps its keyboard behavior. React tracks whether it’s pressed, and CSS sets its size and corners.</li>
      </ul>
      <p className="flex flex-wrap gap-x-5 gap-y-2 pt-4">
        <a href="/docs/components/">Explore components →</a>
        <a href="/about/">About <span className="brand-name">oyn</span></a>
      </p>
    </Article>
  );
}
