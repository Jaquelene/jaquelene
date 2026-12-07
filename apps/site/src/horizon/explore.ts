import type { Place } from "#content/horizon.ts";

const ZOOM = 2.6;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function explore(root: HTMLElement) {
  const places: Place[] = JSON.parse(root.dataset.horizon ?? "[]");
  const world = root.querySelector<HTMLElement>("[data-world]");
  const card = root.querySelector<HTMLElement>("[data-card]");
  const back = root.querySelector<HTMLButtonElement>("[data-back]");
  if (!world || !card || !back) return;
  const fields = ["genre", "title", "line"] as const;

  let opener: HTMLElement | null = null;

  const leave = () => {
    root.removeAttribute("data-zoomed");
    world.style.removeProperty("--zoom");
    world.style.removeProperty("--dx");
    world.style.removeProperty("--dy");
    card.hidden = true;
    opener?.focus();
  };

  const visit = (place: Place, button: HTMLElement) => {
    opener = button;
    const half = 50 / ZOOM;
    world.style.setProperty("--zoom", String(ZOOM));
    world.style.setProperty("--dx", `${50 - clamp(place.x, half, 100 - half)}%`);
    world.style.setProperty("--dy", `${50 - clamp(place.y, half, 100 - half)}%`);
    for (const field of fields) {
      const node = card.querySelector(`[data-${field}]`);
      if (node) node.textContent = place[field];
    }
    root.toggleAttribute("data-zoomed", true);
    card.hidden = false;
    back.focus({ preventScroll: true });
  };

  root.querySelectorAll<HTMLElement>("[data-place]").forEach((button, index) => {
    const place = places[index];
    if (place) button.addEventListener("click", () => visit(place, button));
  });
  back.addEventListener("click", leave);
  new IntersectionObserver(
    ([entry]) => {
      root.toggleAttribute("data-visible", entry?.isIntersecting);
      if (entry?.isIntersecting) root.toggleAttribute("data-lit", true);
    },
    { threshold: 0.3 },
  ).observe(root);
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !card.hidden) leave();
  });
}
