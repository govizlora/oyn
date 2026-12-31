import { Link } from "@registry/ceramic/link";
import { TimeRangeDemo, Heading } from "@/guide-steps";
import { Snippet, Source } from "@/guide-code";
import { pageMeta } from "@/meta";

export const metadata = pageMeta(
  "Styling OYN Components with CSS and Tailwind",
  "Compare CSS and Tailwind examples for Ceramic tabs. Control the track depth and tab height, and set fallback styles for browsers without WebGPU.",
  "/docs/styling/",
);

export default function Styling() {
  return (
    <>
      <h1>Styling</h1>
      <p>
        Our examples use plain CSS. If you use Tailwind, set the same properties
        with utilities.
      </p>
      <TimeRangeDemo />
      <p>
        The track sits 6 px below the surrounding surface. The selected tab
        rises 4 px from the track. A 4 px gap brings the corner radius from 16
        px down to 12 px.
      </p>
      <Heading id="css">Plain CSS</Heading>
      <p>
        For custom tabs, apply <code>range</code> to the tab list and{" "}
        <code>period</code> to each tab. Save these rules in{" "}
        <code>tabs.css</code> and import it in your component. Registry Tabs
        already include their styles.
      </p>
      <Source file="starters/tabs.css" />
      <p>
        Leave the fallback colors and shadow in place until{" "}
        <code>data-oyn-active</code> appears on each surface. This keeps the
        selection visible without WebGPU.
      </p>
      <Heading id="tailwind">Tailwind CSS</Heading>
      <p>
        With Tailwind v4, remove the <code>tabs.css</code> import and replace
        the two class names below. Keep the material refs and keyboard handlers.
      </p>
      <Heading step={1} id="tailwind-track">
        Style the track
      </Heading>
      <p>
        Replace <code>className="range"</code> on the tab list.
      </p>
      <Snippet>{`className="inline-flex gap-1 rounded-2xl p-1
  bg-neutral-500/15
  [--oyn-elevation:-6px]
  data-[oyn-active]:bg-transparent"`}</Snippet>
      <Heading step={2} id="tailwind-face">
        Style each tab
      </Heading>
      <p>
        Replace <code>className="period"</code> on each tab. The selected tab
        uses the fallback shadow until Ceramic takes over.
      </p>
      <Snippet>{`className="rounded-xl px-4 py-2
  [--oyn-elevation:4px]
  aria-selected:bg-[Canvas]
  aria-selected:shadow-sm
  aria-selected:data-[oyn-active]:bg-transparent
  aria-selected:data-[oyn-active]:shadow-none"`}</Snippet>
      <div className="docs-links">
        <Link href="/docs/ceramic/">Design with Ceramic →</Link>
      </div>
    </>
  );
}
