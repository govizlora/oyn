import { Fragment } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import { tunerSections, type Settings } from "./button-settings";
import "./button-tuner.css";

export function TuningFields({
  settings,
  change,
  sections = tunerSections,
  initialSection = sections[0].title,
}: {
  settings: Settings;
  change: (next: Settings) => void;
  sections?: typeof tunerSections;
  initialSection?: string;
}) {
  return (
    <>
      {sections.map(({ title, controls }) => (
        <details open={title === initialSection} key={title}>
          <summary>{title}</summary>
          <div className="tuner-grid">
            {controls.map(
              ({ group, key, dial: [label, min, max, step, description, category] }, index) => {
                const value = (settings[group] as Record<string, number>)[key];
                const ticks = (value - min) / step;
                const sliderStep = Math.abs(ticks - Math.round(ticks)) < 1e-8 ? step : "any";
                function setValue(next: number) {
                  change({
                    ...settings,
                    [group]: { ...settings[group], [key]: next },
                  });
                }
                return (
                  <Fragment key={key}>
                    {category && category !== controls[index - 1]?.dial[5] && (
                      <h3 className="tuner-category">{category}</h3>
                    )}
                    <Tooltip delay={300}>
                      <TooltipTrigger render={<div />} role="group" aria-label={label} className="tuner-field">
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
                            if (event.key === "Enter") event.currentTarget.blur();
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
                          onChange={(event) => setValue(event.currentTarget.valueAsNumber)}
                        />
                      </TooltipTrigger>
                      <TooltipContent className="tuner-tooltip" sideOffset={6}>
                        {description}
                      </TooltipContent>
                    </Tooltip>
                  </Fragment>
                );
              },
            )}
          </div>
        </details>
      ))}
    </>
  );
}
