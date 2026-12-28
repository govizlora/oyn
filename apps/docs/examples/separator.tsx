import { Separator } from "@registry/ceramic/separator";

export default function SeparatorDemo() {
  return (
    <div style={{ display: "grid", gap: 12, width: "min(100%, 14rem)" }}>
      <strong>Recording settings</strong>
      <Separator />
      <span>48 kHz · 24 bit · Stereo</span>
    </div>
  );
}
