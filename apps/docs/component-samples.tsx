import type { ReactNode } from "react";
import { Link } from "@registry/ceramic/link";
import { ThemeSwitch } from "../theme-switch";
import { ComponentGallery } from "./component-gallery";
import { FavoriteButton, TakeTabs } from "./home-controls";

export function ComponentSamples({ install }: { install: ReactNode }) {
  return (
    <section aria-label="Component samples" className="sample-gallery">
      <div className="sample-theme">
        <h2>Components</h2>
        <ThemeSwitch />
      </div>
      <p>
        <Link href="/about/">OYN</Link> is an open-source WebGPU UI library for
        React and HTML. Move your pointer across the ceramic controls to see how
        light catches their edges.
      </p>
      <ComponentGallery
        previews={{ button: <FavoriteButton />, tabs: <TakeTabs /> }}
      />
      <figure className="sample-install">
        <figcaption>Install Tabs</figcaption>
        {install}
      </figure>
    </section>
  );
}
