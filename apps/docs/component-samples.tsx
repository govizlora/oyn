"use client";

import { Button } from "@/components/ui/oyn/button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/oyn/tabs";
import { StarIcon } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/oyn/card";
import { Recess } from "@/components/ui/oyn/recess";
import { Switch } from "@/components/ui/oyn/switch";
import { ThemeSwitch } from "../theme-switch";

const numbers = ["01", "02", "03"];

function Sample({
  name,
  slug,
  children,
}: {
  name: string;
  slug: string;
  children: ReactNode;
}) {
  return (
    <figure className="sample">
      <Recess className="sample-stage">{children}</Recess>
      <figcaption>
        <Button
          variant="ghost"
          render={<Link href={"/components/" + slug + "/"} />}
        >
          {name} ↗
        </Button>
      </figcaption>
    </figure>
  );
}

function FavoriteButton() {
  const [favorite, setFavorite] = useState(false);
  return (
    <Button
      className="favorite-button"
      aria-label="Favorite"
      aria-pressed={favorite}
      onClick={() => setFavorite((value) => !value)}
    >
      <StarIcon weight={favorite ? "fill" : "regular"} />
    </Button>
  );
}

export function ComponentSamples({ install }: { install: ReactNode }) {
  return (
    <section aria-label="Component samples" className="sample-gallery">
      <div className="sample-theme">
        <h2>Try Ceramic</h2>
        <ThemeSwitch />
      </div>
      <p>
        Native HTML handles input. WebGPU draws the surfaces and reflections.
      </p>
      <div className="sample-grid">
        <Sample name="Button" slug="button">
          <FavoriteButton />
        </Sample>
        <Sample name="Switch" slug="switch">
          <Switch aria-label="Monitoring" defaultChecked />
        </Sample>
        <Sample name="Tabs" slug="tabs">
          <Tabs defaultValue="01" className="sample-tabs">
            <TabsList aria-label="Samples">
              {numbers.map((n) => (
                <TabsTab key={n} value={n}>
                  {n}
                </TabsTab>
              ))}
            </TabsList>
            {numbers.map((n) => (
              <TabsPanel key={n} className="sample-panel" value={n}>
                Take {n}
              </TabsPanel>
            ))}
          </Tabs>
        </Sample>
        <Sample name="Card" slug="card">
          <Card className="sample-card">
            Field notes<p>Morning rain · 03:28</p>
          </Card>
        </Sample>
        <figure className="sample-install">
          <figcaption>Install Tabs</figcaption>
          {install}
        </figure>
      </div>
    </section>
  );
}
