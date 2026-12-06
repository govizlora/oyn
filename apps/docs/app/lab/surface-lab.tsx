"use client";

import { useState, type CSSProperties } from "react";
import { Button, ButtonSettingsContext } from "@/components/ui/oyn/button";
import {
  initialSettings,
  tunerSections,
  type Settings,
} from "../../button-settings";
import { SaveDefaults } from "../../save-defaults";
import { TuningFields } from "../../tuning-fields";
import "./surface-lab.css";

const pigments = [
  ["Secondary gray", "#f5f5f5", "#171717"],
  ["Red", "#af2838", "#fff"],
  ["Black", "#000000", "#fff"],
] as const;
const grounds = [
  ["White", "#fff", "#171717"],
  ["Deep green", "#184c3c", "#fff"],
  ["Black", "#000", "#fff"],
] as const;
const sections = tunerSections.map(({ title, controls }) => ({
  title,
  controls: controls.filter(
    ({ key }) => key !== "ghostPress",
  ),
}));

function Samples({ settings, color }: { settings: Settings; color: string }) {
  const [selected, setSelected] = useState(false);
  return (
    <ButtonSettingsContext
      value={{ ...settings, surface: { ...settings.surface, color } }}
    >
      <div className="lab-samples">
        <Button variant="secondary" className="lab-card">
          Card
        </Button>
        <Button variant="secondary" className="lab-button">
          Press
        </Button>
        <Button
          variant="secondary"
          className="lab-button"
          aria-pressed={selected}
          onClick={() => setSelected(!selected)}
        >
          Toggle
        </Button>
      </div>
    </ButtonSettingsContext>
  );
}

export function SurfaceLab() {
  const [settings, setSettings] = useState(initialSettings);
  return (
    <main className="surface-lab">
      <h1>Surface Lab</h1>
      <p className="lab-intro">
        Move the pointer across a surface or press it. Every sample uses the
        same light.
      </p>
      <div className="lab-layout">
        <div className="lab-matrix">
          {grounds.flatMap(([ground, background, ink]) =>
            pigments.map(([name, color, text]) => (
              <section
                key={ground + name}
                className="lab-cell"
                style={
                  {
                    background,
                    color: ink,
                    "--pigment": color,
                    "--ink": text,
                  } as CSSProperties
                }
              >
                <h2 className="lab-caption">
                  {name} on {ground.toLowerCase()}
                </h2>
                <Samples settings={settings} color={color} />
              </section>
            )),
          )}
        </div>
        <aside className="lab-panel" aria-label="Surface tuning">
          <h2>Surface tuning</h2>
          <TuningFields
            sections={sections}
            initialSection="Ceramic material"
            settings={settings}
            change={setSettings}
          />
          {process.env.NODE_ENV === "development" && (
            <SaveDefaults settings={settings} />
          )}
          <button
            type="button"
            onClick={() => {
              setSettings(initialSettings);
            }}
          >
            Reset Lab
          </button>
        </aside>
      </div>
    </main>
  );
}
