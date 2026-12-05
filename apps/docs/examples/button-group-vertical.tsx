"use client";

import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { Button, ButtonGroup } from "@/components/ui/oyn/button";

export default function VerticalGroup() {
  return (
    <ButtonGroup aria-label="Zoom controls" orientation="vertical">
      <Button size="icon" variant="secondary" aria-label="Zoom in">
        <PlusIcon />
      </Button>
      <Button size="icon" variant="secondary" aria-label="Zoom out">
        <MinusIcon />
      </Button>
    </ButtonGroup>
  );
}
