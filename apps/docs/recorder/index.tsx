"use client";
import { Switch } from "@/components/ui/oyn/switch";
import { useContext, useEffect, useRef } from "react";
import { mountRecorder } from "./recorder";
import { SiteInputs } from "../surface-provider";
import "./style.css";
import "./inspection.css";

export function Recorder({ markup }: { markup: string }) {
  const root = useRef<HTMLDivElement>(null);
  const inputs = useContext(SiteInputs);
  useEffect(() => {
    if (root.current && inputs) return mountRecorder(root.current, inputs);
  }, [inputs]);
  return (
    <div ref={root} className="field-recorder recorder-demo">
      <div dangerouslySetInnerHTML={{ __html: markup }} />
      <div className="inspection">
        <svg className="leader" aria-hidden="true">
          <defs>
            <marker
              id="finish-pin"
              markerWidth="12"
              markerHeight="12"
              refX="6"
              refY="6"
              markerUnits="userSpaceOnUse"
            >
              <circle
                cx="6"
                cy="6"
                r="4"
                fill="#ff601a"
                stroke="white"
                strokeWidth="1.5"
              />
            </marker>
          </defs>
          <path pathLength="1" markerStart="url(#finish-pin)" />
        </svg>
        <div className="annotation" aria-live="polite" />
        <label className="mode">
          <Switch aria-label="Material layer" defaultChecked />
          Material layer
        </label>
        <span className="inspection-hint">
          <span className="when-on">
            Switch off the material to see the HTML controls.
          </span>
          <span className="when-off">
            We added a border around each control. Point to one to see its
            finish.
          </span>
        </span>
      </div>
    </div>
  );
}
