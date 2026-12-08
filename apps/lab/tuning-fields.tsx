import { useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import {
  tunerSections,
  type Settings,
  type TunerSection,
} from "./button-settings";
import "./tuning-fields.css";

function SurfaceColorField({
  label,
  color,
  change,
}: {
  label: string;
  color: string;
  change: (color: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  function commit() {
    if (draft === null) return;
    const hex = draft.trim().replace(/^#/, "");
    if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
      setInvalid(true);
      return;
    }
    const digits =
      hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
    change("#" + digits.toLowerCase());
    setDraft(null);
    setInvalid(false);
  }

  return (
    <div className="tuner-field">
      <span>{label}</span>
      <div className="tuner-color-inputs">
        <input
          type="color"
          aria-label={label}
          value={color}
          onChange={(event) => {
            setDraft(null);
            setInvalid(false);
            change(event.target.value);
          }}
        />
        <input
          className="tuner-number"
          type="text"
          aria-label={`${label} HEX`}
          aria-invalid={invalid}
          value={draft ?? color}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => {
            setDraft(event.target.value);
            setInvalid(false);
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") {
              setDraft(null);
              setInvalid(false);
            }
          }}
        />
      </div>
      {invalid && (
        <span className="tuner-color-error" role="alert">
          Enter 3 or 6 hex digits.
        </span>
      )}
    </div>
  );
}

export function TuningFields({
  settings,
  change,
  sections = tunerSections,
  initialSection = sections[0].title,
}: {
  settings: Settings;
  change: (next: Settings) => void;
  sections?: TunerSection[];
  initialSection?: string;
}) {
  return (
    <>
      {sections.map(({ title, groups }) => (
        <details open={title === initialSection} key={title}>
          <summary>{title}</summary>
          {groups.map(({ title: heading, scope, controls, colors }) => (
            <div key={heading ?? title} className="tuner-grid">
              {heading && (
                <div className="tuner-group-heading">
                  <h3 className="tuner-category">{heading}</h3>
                  {scope && <p className="tuner-scope">{scope}</p>}
                </div>
              )}
              {colors &&
                (["black", "white"] as const).map((key) => (
                  <SurfaceColorField
                    key={key}
                    label={key === "black" ? "Black surface" : "White surface"}
                    color={settings.colors[key]}
                    change={(color) =>
                      change({
                        ...settings,
                        colors: { ...settings.colors, [key]: color },
                      })
                    }
                  />
                ))}
              {controls.map(
                ({
                  group,
                  key,
                  dial: [label, min, max, step, description],
                }) => {
                  const value = (settings[group] as Record<string, number>)[
                    key
                  ];
                  const ticks = (value - min) / step;
                  const sliderStep =
                    Math.abs(ticks - Math.round(ticks)) < 1e-8 ? step : "any";
                  function setValue(next: number) {
                    change({
                      ...settings,
                      [group]: { ...settings[group], [key]: next },
                    });
                  }
                  return (
                    <Tooltip key={key} delay={300}>
                      <TooltipTrigger
                        render={<div />}
                        role="group"
                        aria-label={label}
                        className="tuner-field"
                      >
                        <span>{label}</span>
                        <input
                          key={value}
                          className="tuner-number"
                          type="number"
                          aria-label={label}
                          aria-description={description}
                          min={min}
                          max={max}
                          step="any"
                          defaultValue={value}
                          onBlur={({ currentTarget: input }) => {
                            const next = input.valueAsNumber;
                            const bounded = Number.isFinite(next)
                              ? Math.min(max, Math.max(min, next))
                              : value;
                            input.value = String(bounded);
                            if (bounded !== value) setValue(bounded);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter")
                              event.currentTarget.blur();
                            if (event.key === "Escape") {
                              event.currentTarget.value = String(value);
                              event.currentTarget.blur();
                            }
                          }}
                        />
                        <input
                          className="tuner-slider"
                          type="range"
                          aria-label={label}
                          aria-description={description}
                          {...{ min, max, value }}
                          step={sliderStep}
                          onChange={(event) =>
                            setValue(event.currentTarget.valueAsNumber)
                          }
                        />
                      </TooltipTrigger>
                      <TooltipContent className="tuner-tooltip" sideOffset={6}>
                        {description}
                      </TooltipContent>
                    </Tooltip>
                  );
                },
              )}
            </div>
          ))}
        </details>
      ))}
    </>
  );
}
