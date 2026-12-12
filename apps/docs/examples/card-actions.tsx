"use client";

import { useState } from "react";
import { Card } from "@/components/ui/oyn/card";
import { Button } from "@/components/ui/oyn/button";

export default function Quantity() {
  const [count, setCount] = useState(1);
  return (
    <Card style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <Button
        aria-label="Decrease quantity"
        disabled={count === 0}
        onClick={() => setCount(count - 1)}
      >
        −
      </Button>
      <output aria-label="Quantity">{count}</output>
      <Button
        aria-label="Increase quantity"
        onClick={() => setCount(count + 1)}
      >
        +
      </Button>
    </Card>
  );
}
