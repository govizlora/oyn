"use client";

import { Button } from "@/components/ui/oyn/button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/oyn/tabs";
import { StarIcon } from "@phosphor-icons/react";
import { useState } from "react";
const numbers = ["01", "02", "03"];

export function FavoriteButton() {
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

export function TakeTabs() {
  return (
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
  );
}
