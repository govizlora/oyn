"use client";

import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@registry/ceramic/button";
import { ButtonGroup } from "@registry/ceramic/button-group";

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
