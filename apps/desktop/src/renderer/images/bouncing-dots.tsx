import { useEffect, useRef } from "react";

const gap = 18;
const radius = { rest: 1.5, peak: 2.6 };
const opacity = { rest: 0.18, peak: 0.78 };
const hopHeight = 6;
const radiansPerMs = 0.0025;
const radiansPerColumn = 0.42;
const radiansPerRow = 0.23;

export const dotTile = { maskSize: `${gap}px ${gap}px` };

function between({ rest, peak }: typeof radius, lift: number) {
  return rest + (peak - rest) * lift;
}

function liftOf(column: number, row: number, now: number) {
  const phase = now * radiansPerMs - column * radiansPerColumn - row * radiansPerRow;
  return Math.max(0, Math.sin(phase)) ** 2;
}

export function BouncingDots({ className }: { className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const { color } = getComputedStyle(canvas);
    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;

    function paint(now: number) {
      if (!canvas || !context) return;
      const scale = window.devicePixelRatio;
      const columns = Math.ceil(canvas.width / scale / gap);
      const rows = Math.ceil(canvas.height / scale / gap);
      context.resetTransform();
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.scale(scale, scale);
      context.fillStyle = color;
      for (let column = 0; column < columns; column++) {
        for (let row = 0; row < rows; row++) {
          const lift = isStill ? 0 : liftOf(column, row, now);
          context.globalAlpha = between(opacity, lift);
          context.beginPath();
          context.arc(
            (column + 0.5) * gap,
            (row + 0.5) * gap - lift * hopHeight,
            between(radius, lift),
            0,
            Math.PI * 2,
          );
          context.fill();
        }
      }
    }

    const resizes = new ResizeObserver(([entry]) => {
      const size = entry?.devicePixelContentBoxSize[0];
      if (!size) return;
      canvas.width = size.inlineSize;
      canvas.height = size.blockSize;
      paint(performance.now());
    });
    resizes.observe(canvas, { box: "device-pixel-content-box" });

    const visibility = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frame);
      if (isStill || !entries.at(-1)?.isIntersecting) return;
      frame = requestAnimationFrame(function step(now) {
        paint(now);
        frame = requestAnimationFrame(step);
      });
    });
    visibility.observe(canvas);

    return () => {
      resizes.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`bg-fill text-muted ${className}`} />;
}
