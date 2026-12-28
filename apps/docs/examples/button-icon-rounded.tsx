"use client";

import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@registry/ceramic/button";

export default function ButtonIconRounded() {
  return (
    <Button size="icon" style={{ borderRadius: 999 }} aria-label="Add">
      <PlusIcon />
    </Button>
  );
}
