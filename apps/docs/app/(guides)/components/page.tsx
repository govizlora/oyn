import { pageMeta } from "@/meta";
import { ComponentGallery } from "@/component-gallery";

export const metadata = pageMeta(
  "Tactile React Components — OYN",
  "Explore interactive React components with real-time lighting, from ceramic buttons to sculpted keycaps. Copy the source or install with the shadcn CLI.",
  "/components/",
);

export default function Components() {
  return (
    <>
      <h1>Components</h1>
      <p>
        Try the React controls below. Open a component to copy its source or
        install it with the shadcn CLI.
      </p>
      <ComponentGallery />
    </>
  );
}
