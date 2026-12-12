import { Switch } from "@/components/ui/oyn/switch";

export default function SwitchDemo() {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <Switch name="monitor" defaultChecked />
      Input monitoring
    </label>
  );
}
