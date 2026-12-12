import { componentsIndex } from "../../../catalog";
import { pageMeta } from "../../../meta";
import { Button } from "@/components/ui/oyn/button";
import { Recess } from "@/components/ui/oyn/recess";
import { Card } from "@/components/ui/oyn/card";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";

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
      <div className="gallery">
        {componentsIndex.map(async ({ href, slug, title }) => {
          const { default: Demo } = await import(
            `../../../examples/${slug}.tsx`
          );
          return (
            <Card className="gallery-item" key={slug}>
              <Recess className="gallery-demo">
                <Demo />
              </Recess>
              <Button
                render={<Link href={href} />}
                variant="ghost"
                aria-label={"Open " + title}
                className="gallery-link"
              >
                {title}
                <ArrowRight />
              </Button>
            </Card>
          );
        })}
      </div>
    </>
  );
}
