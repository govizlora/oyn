import { ThemeSwitch } from "../theme-switch";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Button, ButtonSettingsContext } from "../../registry/ceramic/button";
import {
  tunerSections,
  legacyTunerSections,
  type Settings,
} from "./button-settings";
import { initialSettings, restoreSettings } from "./tuning-draft";
import { SaveDefaults } from "./save-defaults";
import { TuningFields } from "./tuning-fields";
import { SectionPreview } from "./section-preview";
import "./surface-lab.css";

type SurfaceChoice = keyof typeof initialSettings.colors | { custom: string };
// Each arrangement fills four columns and six rows.
const arrangements = [
  [[3, 3], [1, 2], [1, 1], [2, 2], [2, 1], [1, 1], [1, 2], [3, 1]],
  [[2, 4], [2, 1], [1, 2], [1, 1], [1, 1], [2, 1], [3, 2], [1, 1], [1, 1]],
  [[4, 2], [1, 3], [3, 1], [2, 2], [1, 1], [1, 1], [2, 1], [2, 1]],
] as const;

function inkFor(hex: string) {
  const [r, g, b] = [1, 3, 5].map(start => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? "#000" : "#fff";
}

export function SurfaceLab({ defaults = initialSettings, legacy = false }: { defaults?: Settings; legacy?: boolean }) {
  const [draft, setDraft] = useState<{ settings: typeof defaults; choice: SurfaceChoice }>({
    settings: defaults, choice: "white",
  });
  const { settings, choice } = draft;
  const storageKey = legacy ? "oyn.legacy-lab.62266b7.draft" : "oyn.surface-lab.draft";
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
      const choice = saved?.choice;
      const restored = restoreSettings(saved?.settings, legacy);
      if (restored && (choice === "black" || choice === "white" ||
        (typeof choice?.custom === "string" && /^#[0-9a-f]{6}$/i.test(choice.custom)))) {
        setDraft({ settings: restored, choice });
      }
    } catch {}
  }, [storageKey, legacy]);
  function change(next: typeof draft) {
    setDraft(next);
    try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
  }
  const initialSection = legacy ? "Ceramic Legacy" : tunerSections[0].title;
  const color = typeof choice === "string" ? settings.colors[choice] : choice.custom;
  const [sample, setSample] = useState<HTMLButtonElement | null>(null);
  const setInitialSample = useCallback((element: HTMLElement | null) => {
    if (element instanceof HTMLButtonElement) setSample(previous => previous ?? element);
  }, []);
  const [selected, setSelected] = useState(false);
  return (
    <main className="surface-lab">
      <header className="lab-toolbar">
        <h1 className="lab-title">{legacy ? "Legacy Lab" : "Surface Lab"}</h1>
        <a href={legacy ? "/" : "/legacy/"}>{legacy ? "Surface Lab" : "Legacy Lab"}</a>
        <ThemeSwitch />
        <fieldset className="lab-palette">
          <legend>Surface</legend>
          {(["black", "white"] as const).map(key => (
            <button key={key} type="button" className="lab-swatch"
              aria-label={key === "black" ? "Black" : "White"}
              style={{ backgroundColor: settings.colors[key] }}
              aria-pressed={choice === key} onClick={() => change({ settings, choice: key })} />
          ))}
          <label className="lab-custom">
            Custom
            <input type="color" aria-label="Custom surface color" value={color}
              onChange={event => change({ settings, choice: { custom: event.target.value } })} />
          </label>
        </fieldset>
      </header>
      <SectionPreview sample={sample} settings={settings} legacy={legacy} />
      <ButtonSettingsContext value={{ ...settings, surface: { ...settings.surface, color } }}>
        <section className="lab-board" aria-label="Surface samples"
          style={{ "--pigment": color, "--ink": inkFor(color) } as CSSProperties}>
          <div className="lab-composition">
            {Array.from({ length: 6 }, (_, group) => (
              <div key={group} className="lab-cluster">
                {arrangements[group % arrangements.length].map(([columns, rows], index) => {
                  const toggle = group === 0 && index === 4;
                  const ghost = group === 0 && index === 2;
                  const label = rows === 1 ? (toggle ? "Toggle" : ghost ? "Ghost" : "Press") : undefined;
                  return (
                    <Button key={index} ref={group === 0 && index === 0 ? setInitialSample : undefined}
                      onFocus={event => setSample(event.currentTarget as HTMLButtonElement)} variant={ghost ? "ghost" : "secondary"} className={rows > 1 ? "lab-piece lab-card" : "lab-piece"}
                      style={{ gridColumn: `span ${columns}`, gridRow: `span ${rows}` }}
                      aria-label={label ?? `Card ${group + 1}.${index + 1}`}
                      aria-pressed={toggle ? selected : undefined}
                      onClick={event => {
                        setSample(event.currentTarget as HTMLButtonElement);
                        if (toggle) setSelected(value => !value);
                      }}>
                      {label}
                    </Button>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      </ButtonSettingsContext>
      <aside className="lab-panel" aria-label="Surface tuning">
        <h2>Surface tuning</h2>
        <TuningFields sections={legacy ? legacyTunerSections : tunerSections} initialSection={initialSection}
          settings={settings} change={settings => change({ settings, choice })} />
        {import.meta.env.DEV && <SaveDefaults legacy={legacy} settings={settings} />}
        <button type="button" onClick={() => {
          setDraft({ settings: defaults, choice: "white" });
          try { sessionStorage.removeItem(storageKey); } catch {}
          setSelected(false);
        }}>Reset Lab</button>
      </aside>
    </main>
  );
}
