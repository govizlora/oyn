import Link from "next/link";
import { Link as TextLink } from "@registry/ceramic/link";
import { Button } from "@registry/ceramic/button";
import { Kbd } from "@registry/ceramic/kbd";
import { TabsPanel } from "@registry/ceramic/tabs";
import { InstallCommand } from "@/component-example";
import { TimeRangeDemo, Heading, SetupTabs } from "@/guide-steps";
import { Snippet, Source } from "@/guide-code";
import { RecessedCode } from "@/code-block";
import { origin, pageMeta } from "@/meta";

export const metadata = pageMeta(
  "Get started with OYN in React",
  "Install Ceramic Tabs with the shadcn CLI, build tabs with Base UI or plain React, or add WebGPU materials to your existing components.",
  "/docs/",
);

function Prompt({ task }: { task: string }) {
  return (
    <RecessedCode copyLabel="Copy prompt">
      {`${task}

Use @oyn/react and OynProvider for the Ceramic finish. Read tabs.tsx and tabs.css at ${origin}/r/tabs.json and adapt their material bindings, elevation and motion to the tab track and selection indicator.`}
    </RecessedCode>
  );
}

export default function Docs() {
  return (
    <>
      <h1>Getting started</h1>
      <p>
        Build a time range picker in React 19. Try the arrow keys to move
        between tabs.
      </p>
      <TimeRangeDemo />
      <nav className="section-links" aria-label="Choose a starting point">
        <Button render={<a href="#new" />}>From scratch ↓</Button>
        <Button render={<a href="#existing" />}>Existing project ↓</Button>
      </nav>
      <Heading id="new">From scratch</Heading>
      <p>
        Use our ready-made UI SDK tabs or give your coding agent a prompt for
        Base UI or plain React.
      </p>
      <SetupTabs>
        <TabsPanel value="sdk">
          <Heading id="sdk-create" step={1}>
            Create a Vite app
          </Heading>
          <p>
            Start in an empty folder. If your project already has a working
            shadcn configuration,{" "}
            <TextLink href="#sdk-install">skip to installing Tabs</TextLink>.
          </p>
          <Snippet lang="bash">{`npm create vite@latest my-app -- --template react-ts --no-interactive
cd my-app
npm install
npm pkg set "imports.#src/*=./src/*"`}</Snippet>
          <p>
            The last command maps <code>#src</code> to <code>src/</code> in{" "}
            <code>package.json</code> using{" "}
            <TextLink
              href="https://ui.shadcn.com/docs/package-imports"
              external
            >
              package imports
            </TextLink>
            . Leave Vite and TypeScript settings unchanged.
          </p>
          <Heading id="sdk-config" step={2}>
            Configure the shadcn CLI
          </Heading>
          <p>
            Save this as <code>components.json</code> next to{" "}
            <code>package.json</code>. The CLI reads the style and Tailwind
            fields. You can skip <code>shadcn init</code> and Tailwind
            installation.
          </p>
          <Snippet lang="json">{`{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "src/index.css",
    "baseColor": "neutral",
    "cssVariables": false
  },
  "aliases": {
    "components": "#src/components",
    "utils": "#src/lib/utils",
    "ui": "#src/components/ui"
  }
}`}</Snippet>
          <Heading id="sdk-install" step={3}>
            Install Tabs
          </Heading>
          <p>
            Run this from the project root. The CLI installs OYN and UI SDK
            dependencies and copies the component and its styles into{" "}
            <code>src/components/ui/oyn/</code>.
          </p>
          <InstallCommand item="tabs" />
          <Heading id="sdk-render" step={4}>
            Render the tabs
          </Heading>
          <p>
            Replace <code>src/App.tsx</code> with this example. Adjust the
            relative import if you place it elsewhere.
          </p>
          <Source file="quick-start.tsx" />
          <p id="sdk-run">
            Run <code>npm run dev</code> and open the local URL. Press{" "}
            <Kbd>Tab</Kbd> to focus Week, then <Kbd>→</Kbd> to select Month.
          </p>
        </TabsPanel>
        <TabsPanel value="base">
          <Heading id="base-render">Build with Base UI</Heading>
          <Prompt task="Create a React 19 app with Vite and TypeScript. Use Base UI Tabs for Day, Week and Month, with Week selected." />
        </TabsPanel>
        <TabsPanel value="plain">
          <Heading id="plain-render">Build with plain React</Heading>
          <Prompt task="Create a React 19 app with Vite and TypeScript. Build Day, Week and Month tabs with native buttons and React state. Start on Week and support arrow keys. Skip UI libraries." />
        </TabsPanel>
      </SetupTabs>
      <Heading id="existing">Existing project</Heading>
      <Prompt task="Give my existing tabs the recessed track and raised, sliding indicator from OYN Tabs. Keep my components, layout and keyboard behavior." />
      <Heading id="webgpu">Check WebGPU</Heading>
      <p>
        Open{" "}
        <TextLink
          href="https://webgpu.github.io/webgpu-samples/?sample=helloTriangle"
          external
        >
          WebGPU Samples: Hello Triangle
        </TextLink>{" "}
        in the same browser. A red triangle means WebGPU can render.
      </p>
      <p>
        On localhost or HTTPS, inspect the tab list for{" "}
        <code>data-oyn-active</code>. Without WebGPU, the tabs keep their CSS
        styles and keyboard controls.
      </p>
      <div className="docs-links">
        <Button variant="primary" render={<Link href="/docs/styling/" />}>
          Styling →
        </Button>
        <Button render={<Link href="/components/" />}>
          Explore components
        </Button>
      </div>
    </>
  );
}
