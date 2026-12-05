import { Button, ButtonGroup } from "@/components/ui/oyn/button";

export default function ButtonGroupSizes() {
  return (["xs", "sm", "default", "lg"] as const).map((size) => (
    <div key={size}>
      <ButtonGroup size={size} aria-label={`Clipboard actions (${size})`}>
        <Button variant="secondary">Copy</Button>
        <Button variant="secondary">Paste</Button>
      </ButtonGroup>
      <div>
        <small>{size}</small>
      </div>
    </div>
  ));
}
