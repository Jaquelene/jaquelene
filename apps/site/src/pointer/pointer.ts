const EASE = 0.08;
const SETTLED = 0.5;

export const pointer = { x: innerWidth / 2, y: innerHeight * 0.35 };
const target = { ...pointer };
let moving = false;
let glass: HTMLElement[] = [];
let tilted: HTMLElement[] = [];

function paint() {
  for (const element of tilted) {
    element.style.setProperty("--pointer-nx", `${(pointer.x / innerWidth) * 2 - 1}`);
    element.style.setProperty("--pointer-ny", `${(pointer.y / innerHeight) * 2 - 1}`);
  }

  const placed = glass.map((element) => [element, element.getBoundingClientRect()] as const);
  for (const [element, rect] of placed) {
    element.style.setProperty("--glass-x", `${pointer.x - rect.left}px`);
    element.style.setProperty("--glass-y", `${pointer.y - rect.top}px`);
  }
}

function step() {
  pointer.x += (target.x - pointer.x) * EASE;
  pointer.y += (target.y - pointer.y) * EASE;
  paint();
  moving = Math.hypot(target.x - pointer.x, target.y - pointer.y) > SETTLED;
  if (moving) requestAnimationFrame(step);
}

export function followPointer() {
  glass = [...document.querySelectorAll<HTMLElement>(".glass")];
  tilted = [...document.querySelectorAll<HTMLElement>("[data-pointer]")];
  addEventListener("scroll", paint, { passive: true });
  addEventListener(
    "pointermove",
    (event) => {
      target.x = event.clientX;
      target.y = event.clientY;
      if (!moving) {
        moving = true;
        requestAnimationFrame(step);
      }
    },
    { passive: true },
  );
}
