import { Link as TextLink } from "@registry/ceramic/link";
import Link from "next/link";
import { Button } from "@registry/ceramic/button";
import { Kbd } from "@registry/ceramic/kbd";
import { Separator } from "@registry/ceramic/separator";
import { Recess } from "@registry/ceramic/recess";
import { TimeRangeTabs } from "@/quick-start";
import { InstallCommand, readExampleSource } from "@/component-example";
import { HighlightedCode } from "@/highlighted-code";
import { RecessedCode } from "@/code-block";
import { pageMeta } from "@/meta";
export const metadata = pageMeta(
  "Getting started · oyn Docs",
  "Build a three-option time range picker with Ceramic Tabs and React.",
  "/docs/",
);
export default async function Docs() {
  const example = await readExampleSource("quick-start.tsx");
  return (
    <>
      <h1>Getting started</h1>
      <p>
        Start with a component or give a control you already use a Ceramic
        surface. HTML and your UI library keep handling input and keyboard
        navigation.
      </p>
      <nav className="section-links" aria-label="Choose a starting point">
        <Button render={<a href="#new" />}>New project ↓</Button>
        <Button render={<a href="#existing" />}>Existing project ↓</Button>
      </nav>
      <h2 id="new">Start with a component</h2>
      <p>
        Try this time range picker. Our Tabs use{" "}
        <TextLink href="https://ui-sdk.dev/" external>
          UI SDK
        </TextLink>{" "}
        for selection and keyboard controls. If you build your own components,
        you can use{" "}
        <TextLink href="https://base-ui.com/" external>
          Base UI
        </TextLink>{" "}
        or plain{" "}
        <TextLink href="https://react.dev/" external>
          React
        </TextLink>{" "}
        with the same materials.
      </p>
      <Recess className="docs-demo">
        <TimeRangeTabs />
      </Recess>
      <h2>1. Install Tabs</h2>
      <p>
        Run the shadcn CLI in your React 19 project root. It adds the component
        source, styles and dependencies.
      </p>
      <InstallCommand item="tabs" />
      <h2>2. Render the picker</h2>
      <p>
        Wrap your app in <code>OynProvider</code> once. The example uses the
        default shadcn import alias. Set <code>defaultValue</code> to change the
        initial selection.
      </p>
      <RecessedCode>
        <HighlightedCode lang="tsx">{example}</HighlightedCode>
      </RecessedCode>
      <h2>3. Check the interaction</h2>
      <p>
        Press <Kbd>Tab</Kbd> to focus the picker. Use <Kbd>←</Kbd> and{" "}
        <Kbd>→</Kbd> to switch options. Without WebGPU the same controls keep
        working with CSS.
      </p>
      <Separator />
      <h2 id="existing">Keep your existing components</h2>
      <p>
        Already using a UI library? OYN works with any UI library. Keep your
        button and its behavior. Install <code>@oyn/react</code> and wrap the
        app in <code>OynProvider</code> once.
      </p>
      <ol>
        <li>
          Call <code>useMaterial({"{ material: ceramic }"})</code> in your
          component and attach the returned ref to the visible DOM element. It
          needs room for a canvas child. For an input, use a wrapper.
        </li>
        <li>
          Keep your size, corner radius and focus styles. When{" "}
          <code>data-oyn-active</code> is present, clear the background, border
          and shadow. Keep the original styling as the fallback.
        </li>
        <li>
          Set <code>--oyn-elevation</code> in CSS. Try 4px at rest, 8px on hover
          and 1px while pressed.
        </li>
      </ol>
      <p>
        For plain HTML, bind a surface directly with <code>@oyn/core</code> and{" "}
        <code>@oyn/materials</code>.
      </p>
      <div className="docs-links">
        <Button
          render={
            <a href="https://github.com/govizlora/oyn/tree/main/registry/ceramic" />
          }
        >
          Registry source ↗
        </Button>
        <Button
          render={
            <a href="https://github.com/govizlora/oyn/blob/main/packages/react/README.md" />
          }
        >
          React and DOM examples ↗
        </Button>
      </div>
      <div className="docs-links">
        <Button variant="primary" render={<Link href="/components/" />}>
          Explore components →
        </Button>
        <Button render={<Link href="/docs/ceramic/" />}>
          Design with Ceramic
        </Button>
      </div>
    </>
  );
}
