import { useState } from "react";
import type { Settings } from "./button-settings";

export function SaveDefaults({
  settings,
  legacy = false,
}: {
  settings: Settings;
  legacy?: boolean;
}) {
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{
    settings: Settings;
    message: string;
  }>();
  async function save() {
    setSaving(true);
    try {
      const response = await fetch(legacy ? "/api/button-defaults/?material=legacy" : "/api/button-defaults/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!response.ok) throw Error();
      setResult({ settings, message: legacy ? "Saved Ceramic Legacy defaults." : "Saved Button and Ceramic defaults." });
    } catch {
      setResult({
        settings,
        message: "Could not save defaults. Your settings are still here.",
      });
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="tuner-actions">
      <button type="button" onClick={save} disabled={saving}>
        Save as defaults
      </button>
      <span role="status">
        {result?.settings === settings ? result.message : ""}
      </span>
    </div>
  );
}
