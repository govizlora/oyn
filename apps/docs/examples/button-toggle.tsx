"use client";

import { useState } from "react";
import { Button } from "@registry/ceramic/button";

export default function ButtonToggle() {
  const [pinned, setPinned] = useState(false);
  return (
    <Button aria-pressed={pinned} onClick={() => setPinned(!pinned)}>
      Pin
    </Button>
  );
}
