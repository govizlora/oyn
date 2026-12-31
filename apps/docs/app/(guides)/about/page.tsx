import { Button } from "@registry/ceramic/button";
import Link from "next/link";
import { Link as TextLink } from "@registry/ceramic/link";
import { repositoryUrl } from "@/project-profiles";
import { pageMeta } from "@/meta";
export const metadata = pageMeta(
  "How OYN brings physical materials to HTML with WebGPU",
  "See how OYN uses WebGPU shaders to light native HTML controls, how to add materials to existing React components and what happens without WebGPU.",
  "/about/",
);
export default function About() {
  return (
    <>
      <h1>How OYN works</h1>
      <p>
        OYN is an open-source UI library for building tactile, skeuomorphic
        interfaces in React and HTML. On the{" "}
        <TextLink href="/">field recorder</TextLink>, turn off the material
        layer. The play button loses its porcelain finish, but you can still
        focus it with Tab and press it with Space.
      </p>
      <h2>How does a button catch the light?</h2>
      <p>
        HTML handles focus and clicks. CSS sets the button’s height above the
        panel. As you press it, a WebGPU shader redraws the highlights and
        shadow to match its changing height and the position of your pointer.
      </p>
      <p>
        Try <TextLink href="/docs/ceramic/">Ceramic</TextLink> for raised
        buttons and recessed displays. For a loading effect,{" "}
        <TextLink href={`${repositoryUrl}/tree/main/packages/react#particle`}>
          Particle
        </TextLink>{" "}
        breaks a placeholder into grains that scatter as the content appears.
      </p>
      <h2>Can I use my own controls?</h2>
      <p>
        Yes.{" "}
        <TextLink href="/docs/#existing">
          Apply Ceramic to an existing React component
        </TextLink>{" "}
        or use the{" "}
        <TextLink
          href={`${repositoryUrl}/tree/main/packages/react#without-react`}
        >
          DOM API
        </TextLink>
        . For ready-made controls, explore the{" "}
        <TextLink href="/components/">React component gallery</TextLink>.
      </p>
      <h2>Does OYN use WebGL?</h2>
      <p>
        OYN renders each surface with WebGPU and WGSL shaders in a canvas inside
        the HTML element. If WebGPU is unavailable, the controls fall back to{" "}
        <TextLink href="/docs/styling/">CSS</TextLink>. OYN doesn’t require
        WebGL or use it as a fallback.
      </p>
      <div className="docs-links">
        <Button render={<Link href="/" />}>Try the recorder</Button>
        <Button render={<a href={repositoryUrl} />}>View on GitHub ↗</Button>
      </div>
    </>
  );
}
