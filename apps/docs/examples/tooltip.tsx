import { Button } from "@registry/ceramic/button";
import { Tooltip } from "@registry/ceramic/tooltip";

export default function TooltipDemo() {
  return (
    <Tooltip content="48 kHz · 24 bit · Stereo" toggleable>
      <Button>Audio format</Button>
    </Tooltip>
  );
}
