"use client";
import { useState } from "react";
import type { Settings } from "./button-settings";

export function SaveDefaults({
  settings,
  onSaved,
}: {
  settings: Settings;
  onSaved?: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{
    settings: Settings;
    message: string;
  }>();
  async function save() {
    setSaving(true);
    try {
      const response = await fetch("/api/button-defaults/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!response.ok) throw Error();
      setResult({ settings, message: "Saved Button and Ceramic defaults." });
      onSaved?.();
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
