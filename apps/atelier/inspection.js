export function createInspection(root, signal) {
  const entries = [];
  const mode = root.querySelector(".mode input");
  const note = root.querySelector(".annotation");
  const path = root.querySelector(".leader path");
  const housing = root.querySelector(".housing");
  let selected,
    inspecting = false;
  function drawLeader() {
    if (!selected) return;
    const a = selected.target.getBoundingClientRect();
    const b = note.getBoundingClientRect();
    const origin = path.ownerSVGElement.getBoundingClientRect();
    const x = a.left + a.width / 2 - origin.left;
    const y = a.top + a.height / 2 - origin.top;
    const end = b.left - origin.left - 4;
    const bottom = b.top + b.height / 2 - origin.top;
    const bend = Math.min(24, Math.abs(bottom - y));
    const elbow = end > x ? end - bend : end + bend;
    path.setAttribute("d", `M${x} ${y} L${elbow} ${bottom} H${end}`);
  }
  function refresh(target) {
    const next =
      !mode.checked &&
      entries.find(
        (e) => e.target && e.target === target?.closest("[data-inspect-part]"),
      );
    if (selected === next && inspecting === !mode.checked) return;
    inspecting = !mode.checked;
    selected = next;
    root.toggleAttribute("data-wire", inspecting);
    for (const entry of entries) {
      entry.show(mode.checked || entry === selected);
    }
    note.replaceChildren();
    if (selected) {
      const finish = document.createElement("strong");
      const tag = document.createElement("code");
      [finish.textContent, tag.textContent] = selected.caption;
      note.append(finish, tag);
      drawLeader();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        note.animate([{ opacity: 0, translate: "0 4px" }, { opacity: 1, translate: "0" }], { duration: 180 });
        path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
          duration: 280,
        });
      }
    } else path.removeAttribute("d");
  }
  mode.addEventListener("change", () => refresh(null), { signal });
  for (const event of ["pointerover", "focusin", "pointerdown"])
    housing.addEventListener(
      event,
      (e) => {
        if (!mode.checked) refresh(e.target);
      },
      { signal },
    );
  housing.addEventListener(
    "pointerleave",
    () => {
      if (!mode.checked) refresh(null);
    },
    { signal },
  );
  housing.addEventListener(
    "focusout",
    (e) => {
      if (!mode.checked) refresh(e.relatedTarget);
    },
    { signal },
  );
  window.addEventListener("resize", drawLeader, { signal });
  return (show, target, caption) => {
    if (target) target.dataset.inspectPart = "";
    entries.push({ show, target, caption });
    show(true);
  };
}
