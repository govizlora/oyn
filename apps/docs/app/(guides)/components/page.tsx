import { pageMeta } from "@/meta";
import { ComponentGallery } from "@/component-gallery";

export const metadata = pageMeta(
  "React Component Gallery — OYN",
  "Try ceramic buttons and sculpted keycaps with real-time lighting and shadows. Copy the source or install with the shadcn CLI.",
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
