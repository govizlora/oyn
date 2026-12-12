import type { ReactNode } from "react";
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
        Native HTML handles input. WebGPU draws the surfaces and reflections.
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
