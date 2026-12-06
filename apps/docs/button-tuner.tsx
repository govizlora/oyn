"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ButtonSettingsContext } from "@/components/ui/oyn/button";
import {
  initialSettings,
  validSettings,
  type Settings,
} from "./button-settings";
import { SaveDefaults } from "./save-defaults";
import { TuningFields } from "./tuning-fields";

export function ButtonTuningPage({ children }: { children: ReactNode }) {
  const path = usePathname();
  return /^\/docs\/components\/button(?:-group)?\/?$/.test(path) ? (
    <ButtonTuner>{children}</ButtonTuner>
  ) : (
    children
  );
}

function ButtonTuner({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(initialSettings);
  const [open, setOpen] = useState(false);
  const storageKey = "oyn.button-tuning.v1";
  useEffect(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (validSettings(draft)) setSettings(draft);
    } catch {}
  }, []);
  function change(next: Settings) {
    setSettings(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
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
          <fieldset id="button-tuner-panel" className="tuner-fields">
            <TuningFields settings={settings} change={change} />
            <div className="tuner-actions">
              <SaveDefaults
                settings={settings}
                onSaved={() => localStorage.removeItem(storageKey)}
              />
              <button type="button" onClick={() => change(initialSettings)}>
                Reset to defaults
              </button>
            </div>
          </fieldset>
        )}
      </aside>
    </ButtonSettingsContext.Provider>
  );
}
