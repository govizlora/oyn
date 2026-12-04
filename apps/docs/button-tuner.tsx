"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ButtonSettingsContext } from "@/components/ui/oyn/button";
import {
  dials,
  initialSettings,
  validSettings,
  type Settings,
} from "./button-settings";
import "./button-tuner.css";

export function ButtonTuningPage({ children }: { children: ReactNode }) {
  const path = usePathname();
  return path.replace(/\/$/, "") === "/docs/components/button" ? (
    <ButtonTuner>{children}</ButtonTuner>
  ) : (
    children
  );
}

const groupLabels = {
  behavior: "Button behavior",
  primaryFinish: "Primary finish",
  finish: "Ceramic finish",
};

function ButtonTuner({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(initialSettings);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const storageKey = "oyn.button-tuning.v1";
  useEffect(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (draft?.behavior && Object.hasOwn(draft.behavior, "primaryHeight")) {
        delete draft.behavior.primaryHeight;
        delete draft.behavior.secondaryHeight;
        draft.behavior.height = initialSettings.behavior.height;
      }
      if (draft && !Object.hasOwn(draft, "primaryFinish"))
        draft.primaryFinish = { ...initialSettings.primaryFinish, ...draft.primaryShadow };
      if (draft?.finish && draft.primaryFinish) {
        // The old Primary glow was a diffuse overlay with a different brightness scale.
        for (const key of ["pointerGlowRadius", "pointerGlowStrength", "shadowDirectionScale"] as const) {
          const previous = draft.primaryFinish[key];
          const oldDefault = (key === "pointerGlowStrength" && previous === 0.1)
            || (key === "pointerGlowRadius" && previous === 80);
          draft.finish[key] ??= oldDefault ? initialSettings.finish[key] : previous ?? initialSettings.finish[key];
          delete draft.primaryFinish[key];
        }
      }
      if (validSettings(draft)) setSettings(draft);
    } catch {}
  }, []);
  function change(next: Settings) {
    setSettings(next);
    setMessage("");
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  }
  async function save() {
    setSaving(true);
    try {
      const response = await fetch("/api/button-defaults/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!response.ok) throw Error();
      setMessage("Saved Button and Ceramic defaults.");
      try {
        localStorage.removeItem(storageKey);
      } catch {}
    } catch {
      setMessage("Could not save defaults. Your settings are still here.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <ButtonSettingsContext.Provider value={settings}>
      {children}
      <aside className="button-tuner" aria-label="Button tuning">
        <button
          className="tuner-trigger"
          type="button"
          aria-expanded={open}
          aria-controls="button-tuner-panel"
          onClick={() => setOpen(!open)}
        >
          Tune Button
        </button>
        {open && (
          <fieldset
            id="button-tuner-panel"
            disabled={saving}
            className="tuner-fields"
          >
            {(Object.keys(groupLabels) as (keyof Settings)[]).map((group) => (
              <details open={group === "behavior"} key={group}>
                <summary>{groupLabels[group]}</summary>
                <div className="tuner-grid">
                  {Object.entries(dials[group]).map(
                    ([key, [label, min, max, step]]) => {
                      const value = (settings[group] as Record<string, number>)[
                        key
                      ];
                      return (
                        <label className="tuner-field" key={key}>
                          <span>{label}</span>
                          <output>{value}</output>
                          <input
                            className="tuner-slider"
                            type="range"
                            aria-label={label}
                            {...{ min, max, step, value }}
                            onChange={(event) =>
                              change({
                                ...settings,
                                [group]: {
                                  ...settings[group],
                                  [key]: event.currentTarget.valueAsNumber,
                                },
                              })
                            }
                          />
                        </label>
                      );
                    },
                  )}
                </div>
              </details>
            ))}
            <p>
              Ceramic defaults apply to every Ceramic surface. Primary uses the
              glossy finish in both themes.
            </p>
            <div className="tuner-actions">
              <button type="button" onClick={save}>
                Save as defaults
              </button>
              <button type="button" onClick={() => change(initialSettings)}>
                Reset to defaults
              </button>
              <span role="status">{message}</span>
            </div>
          </fieldset>
        )}
      </aside>
    </ButtonSettingsContext.Provider>
  );
}
