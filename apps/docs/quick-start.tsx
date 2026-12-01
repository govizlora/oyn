import "./quick-start.css";
import { useState } from "react";
import { OynProvider, ceramic, useMaterial } from "@oyn/react";

export function CeramicButton() {
  const [pressed, setPressed] = useState(false);
  const ref = useMaterial({
    material: ceramic,
    props: { elevation: pressed ? -3 : 8 },
  });

  return (
    <button
      type="button"
      ref={ref}
      aria-pressed={pressed}
      onClick={() => setPressed(!pressed)}
      className="pin-button"
    >
      Pin{pressed ? " ✓" : ""}
    </button>
  );
}

export default function App() {
  return (
    <OynProvider>
      <CeramicButton />
    </OynProvider>
  );
}
