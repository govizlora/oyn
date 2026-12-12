import { Card } from "@/components/ui/oyn/card";

export default function CardDemo() {
  return (
    <Card style={{ width: "min(100%, 20rem)" }}>
      <strong>Field notes</strong>
      <p style={{ margin: "6px 0 0" }}>
        Soft morning light, recorded at the edge of the forest.
      </p>
    </Card>
  );
}
