import { Button } from "@/components/ui/oyn/button";
import Link from "next/link";
import { pageMeta } from "../../../meta";
export const metadata = pageMeta(
  "About oyn — WebGPU materials for native HTML",
  "Explore Ceramic and Particle, two WebGPU materials for native HTML elements. Use oyn with plain DOM or React.",
  "/about/",
);
export default function About() {
  return (
    <>
      <h1>UI you can feel</h1>
      <p>
        <span className="brand-name">oyn</span> brings WebGPU materials to
        native HTML. A button keeps its text, keyboard focus, and click behavior
        while a shader draws its surface. Use{" "}
        <span className="brand-name">oyn</span> with plain DOM or React.
      </p>
      <h2>Materials</h2>
      <dl>
        <dt>Ceramic</dt>
        <dd>
          Raise a button to catch the light, or recess a track to hold a shadow.
        </dd>
        <dt>Particle</dt>
        <dd>
          Show loading content as fine grains that scatter when the content is
          ready.
        </dd>
      </dl>
      <div className="docs-links">
        <Button render={<Link href="/" />}>Try the recorder</Button>
        <Button render={<a href="https://github.com/govizlora/oyn" />}>
          View on GitHub ↗
        </Button>
      </div>
    </>
  );
}
