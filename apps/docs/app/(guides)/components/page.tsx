import { pageMeta } from "../../../meta";
import { ComponentGallery } from "../../../component-gallery";

export const metadata = pageMeta(
  "Components · oyn",
  "Try Ceramic components and copy their React source.",
  "/components/",
);

export default function Components() {
  return (
    <>
      <h1>Components</h1>
      <p>
        Try the controls here. Open a component for its install command and
        source.
      </p>
      <ComponentGallery />
    </>
  );
}
