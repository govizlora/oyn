/** Browser signals wake the engine; only the material interprets CSS values. */
export function observeDocument({
  styleChanged,
  invalidateLayout,
  invalidatePosition,
  refreshColors,
  playbackChanged,
}: {
  styleChanged(host: HTMLElement): void;
  invalidateLayout(): void;
  invalidatePosition(): void;
  refreshColors(): void;
  playbackChanged(event: TransitionEvent | AnimationEvent): void;
}) {
  const root = document.documentElement;
  const themeKey = () =>
    JSON.stringify([
      root.dataset.theme,
      root.classList.contains("dark"),
      root.style.colorScheme,
    ]);
  let theme = themeKey();
  const preference = matchMedia("(prefers-color-scheme: dark)");
  preference.addEventListener("change", refreshColors);
  const resize = new ResizeObserver(invalidateLayout);
  // A CSS transform can bring a sleeping canvas back without scrolling.
  // This only wakes Core; the frame uses current bounds for both culling and light.
  const crossings = new IntersectionObserver(invalidatePosition);
  const mutations = new MutationObserver((records) => {
    if (records.some((record) => record.target === root)) {
      const next = themeKey();
      if (next !== theme) {
        theme = next;
        refreshColors();
        return;
      }
    }
    for (const record of records) {
      if (
        record.attributeName !== "style" ||
        !(record.target instanceof HTMLElement)
      ) {
        invalidateLayout();
        return;
      }
      styleChanged(record.target);
    }
  });
  mutations.observe(root, { subtree: true, childList: true, attributes: true });
  const events = new AbortController();
  const capture = { capture: true, signal: events.signal };
  for (const name of [
    "transitionstart",
    "transitionend",
    "transitioncancel",
    "animationstart",
    "animationend",
    "animationcancel",
  ] as const)
    window.addEventListener(name, playbackChanged, capture);
  // Instant CSS states (including reduced motion) emit no transition events.
  for (const name of [
    "pointerover",
    "pointerout",
    "pointerdown",
    "pointerup",
    "pointercancel",
    "focusin",
    "focusout",
    "keydown",
    "keyup",
    "blur",
  ] as const)
    window.addEventListener(name, invalidatePosition, capture);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
    "change",
    invalidatePosition,
    { signal: events.signal },
  );
  window.addEventListener("scroll", invalidatePosition, capture);
  window.visualViewport?.addEventListener("scroll", invalidatePosition, {
    signal: events.signal,
  });
  window.visualViewport?.addEventListener("resize", invalidatePosition, {
    signal: events.signal,
  });
  window.addEventListener("resize", invalidateLayout, {
    signal: events.signal,
  });
  // A DPR-only change need not emit an element resize.
  let resolution: MediaQueryList;
  function watchResolution() {
    resolution?.removeEventListener("change", resolutionChanged);
    resolution = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    resolution.addEventListener("change", resolutionChanged);
  }
  function resolutionChanged() {
    watchResolution();
    invalidateLayout();
  }
  watchResolution();
  return {
    resize,
    crossings,
    mutations,
    preference,
    dispose() {
      mutations.disconnect();
      preference.removeEventListener("change", refreshColors);
      resize.disconnect();
      crossings.disconnect();
      events.abort();
      resolution.removeEventListener("change", resolutionChanged);
    },
  };
}
