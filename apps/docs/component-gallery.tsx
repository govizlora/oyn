import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/oyn/button";
import { Card } from "@/components/ui/oyn/card";
import { Recess } from "@/components/ui/oyn/recess";

import { componentsIndex } from "./catalog";

export function ComponentGallery({
  previews = {},
}: {
  previews?: Record<string, ReactNode>;
}) {
  return (
    <div className="gallery">
      {componentsIndex.map(async ({ slug, title, href }) => {
        const { default: Demo } = await import(`./examples/${slug}.tsx`);
        return (
          <figure key={slug} className="gallery-item">
            <Card className="gallery-shell">
              <Recess className="gallery-demo">
                {previews[slug] ?? <Demo />}
              </Recess>
              <Button
                render={<Link href={href} />}
                variant="ghost"
                aria-label={"Open " + title}
                className="gallery-link"
              >
                {title}
                <ArrowRightIcon />
              </Button>
            </Card>
          </figure>
        );
      })}
    </div>
  );
}
