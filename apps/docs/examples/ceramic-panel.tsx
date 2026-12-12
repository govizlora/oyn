import { Card } from "@/components/ui/oyn/card";
import { Recess } from "@/components/ui/oyn/recess";
import { Switch } from "@/components/ui/oyn/switch";

export default function ControlPanel() {
  return (
    <Card style={{ padding: 6, borderRadius: 22, width: "min(100%, 20rem)" }}>
      <Recess style={{ padding: 20, borderRadius: 16 }}>
        <code>48 kHz · 24 bit</code>
      </Recess>
      <label
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: 14,
        }}
      >
        Input monitoring
        <Switch defaultChecked />
      </label>
    </Card>
  );
}
