import { pageMeta } from "../../../../meta";
import { ComponentExample } from "../../../../component-example";
import { Button } from "@/components/ui/oyn/button";
import Link from "next/link";

export const metadata = pageMeta(
  "Ceramic · oyn Docs",
  "Design with raised controls, recessed content and concentric corners.",
  "/docs/ceramic/",
);

export default function CeramicGuide() {
  return (
    <>
      <h1>Design with Ceramic</h1>
      <p>
        Start with the plane around a part. Raise the parts you press. Sink
        displays and input fields into the surface that holds them.
      </p>
      <ComponentExample name="ceramic-panel" title="A control panel" />
      <p>
        Try the switch. The thumb lifts and presses while the housing stays
        still. Move the pointer across the face to see the light travel.
      </p>
      <h2>Keep the gap even</h2>
      <p>
        Use 4–8 px between nested faces. Subtract that gap from the outer radius
        to keep the curves concentric. The card above uses 22 px, the inset uses
        16 px and the gap is 6 px.
      </p>
      <h2>Let CSS set the height</h2>
      <p>
        Set <code>--oyn-elevation</code> on the material host. Positive lengths
        raise the face, zero sits flush and negative lengths create a recess.
        Use <code>:hover</code>, <code>:focus-visible</code> and{" "}
        <code>:active</code> for controls. A static readout keeps its depth.
      </p>
      <h2>Make room for light</h2>
      <p>
        When binding Ceramic directly, set <code>maxElevation</code> to the
        highest point in the animation so the shadow fits. Use <code>rim</code>{" "}
        for the raised shoulder and <code>insetWallWidth</code> for the recessed
        wall.
      </p>
      <div className="docs-links">
        {["Card", "Recess", "Switch"].map((name) => (
          <Button
            key={name}
            render={<Link href={"/components/" + name.toLowerCase() + "/"} />}
          >
            {name} →
          </Button>
        ))}
      </div>
    </>
  );
}
