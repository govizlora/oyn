import { useLayoutEffect, useState } from "react";
import type { Settings } from "./button-settings";

type SectionProps = {
  sample: HTMLButtonElement | null;
  settings: Settings;
  legacy: boolean;
};

export function SectionPreview({ sample, settings, legacy }: SectionProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    if (!sample) return;
    function measure() {
      const { width, height } = sample!.getBoundingClientRect();
      setSize(previous => previous.width === width && previous.height === height
        ? previous : { width, height });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sample);
    return () => observer.disconnect();
  }, [sample]);

  const elevation = settings.behavior.height;
  const half = size.width / 2;
  const minor = Math.min(half, size.height / 2);
  const rim = Math.min(settings.surface.rim, minor);
  const rise = Math.min(Math.max(elevation, 0), rim);
  const wall = Math.min(settings.surface.insetWallWidth, Math.max(0, minor - 1));
  const base = elevation - rise;
  const nominal = legacy && elevation > 0;
  const name = sample?.getAttribute("aria-label") ?? "Sample";

  function profile(x: number) {
    const distance = Math.min(half - Math.abs(x), minor);
    if (elevation < 0) {
      if (wall === 0 || distance >= wall) return elevation;
      const t = distance / wall;
      const remaining = legacy ? (1 - t) ** 3 / (1 + 25.5 * t) : (1 - Math.sqrt(t)) ** 3;
      return elevation * (1 - remaining);
    }
    if (nominal || rise === 0) return elevation;
    const u = Math.max(0, 1 - distance / rim);
    const crown = 1 - 0.12 * (x / Math.max(half, size.height / 2)) ** 2;
    return base + rise * crown * Math.sqrt(1 - u ** 3);
  }

  // Cosine spacing resolves the vertical tangents at the silhouette.
  const points = Array.from({ length: 257 }, (_, index) => {
    const x = -half * Math.cos(Math.PI * index / 256);
    return `${x.toFixed(3)},${(-profile(x)).toFixed(3)}`;
  });
  if (elevation < 0 && wall === 0) {
    points.unshift(`${-half},0`);
    points.push(`${half},0`);
  }
  const span = Math.max(size.width + 24, 136);
  const closed = elevation > 0 && !nominal && rise > 0;
  return (
    <aside className="lab-panel lab-section" aria-label="Cross section">
      <h2>Cross section</h2>
      <p className="lab-section-hint">Select a sample to see its resting profile.</p>
      {size.width > 0 && <>
        <figure className="lab-section-figure">
          <figcaption>{name} · {Math.round(size.width)} × {Math.round(size.height)} px</figcaption>
          <svg className="lab-section-plot" viewBox={`${-span / 2} -76 ${span} 152`}
            role="img" aria-label={`Horizontal center section of ${name} at ${elevation} px elevation`}>
            <line className="lab-section-ground" x1={-span / 2} x2={span / 2} y1="0" y2="0" />
            {closed && <path className="lab-section-base" d={`M${points.join(" L")} Z`} />}
            <polyline className="lab-section-surface" points={points.join(" ")} />
          </svg>
        </figure>
        <div className="lab-section-value"><span>Resting elevation</span><strong>{elevation} px</strong></div>
        <div className="lab-section-key"><i />Ground · 0 px</div>
        {closed && <p className="lab-section-hint">The fill closes the section at the shoulder base. The shader models the upper surface.</p>}
        {nominal && <p className="lab-section-hint">The line marks the face elevation. Legacy uses separate shading normals for the raised edge.</p>}
      </>}
    </aside>
  );
}
