import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Link } from "@tanstack/react-router";
import type { Asset } from "#bridge/assets.ts";
import { assets, assetUrl } from "#renderer/assets/assets.ts";
import { useStore } from "#renderer/store.ts";

const columnCount = 6;
const imagesPerColumn = 8;
const tilePixels = 240;

const glows = [
  { color: "var(--theme-accent)", className: "top-[5%] left-[8%]", to: "18% 10%" },
  { color: "var(--theme-series-2)", className: "top-[20%] right-[6%]", to: "-20% -8%" },
  { color: "var(--theme-series-4)", className: "bottom-0 left-[30%]", to: "10% -16%" },
];

function toColumns(images: readonly Asset[]) {
  const recent = images
    .toSorted((a, b) => b.createdAt - a.createdAt)
    .slice(0, columnCount * imagesPerColumn);
  return Array.from({ length: columnCount }, (_, column) =>
    Array.from(
      { length: imagesPerColumn },
      (_, row) => recent[(row + column * 3) % recent.length]!,
    ),
  );
}

function aspectRatio({ width, height }: Asset) {
  return width > 0 && height > 0 ? Math.min(Math.max(width / height, 0.75), 1.6) : 1;
}

function ImageWall({ images }: { images: readonly Asset[] }) {
  return (
    <div
      aria-hidden
      className="absolute inset-0 -z-10 grid scale-125 -rotate-6 grid-cols-4 gap-2.5 px-2.5 mask-b-from-0% mask-b-to-80% @3xl:grid-cols-6"
    >
      {toColumns(images).map((column, index) => (
        <div key={index} className="shelf-drift odd:[animation-direction:reverse] odd:-mt-20">
          {[...column, ...column].map((image, row) => (
            <div key={row} className="pb-2.5">
              <img
                src={assetUrl(image.id, tilePixels)}
                alt=""
                decoding="async"
                className="w-full rounded-lg bg-fill object-cover"
                style={{ aspectRatio: aspectRatio(image) }}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Glow() {
  return (
    <div aria-hidden className="absolute -inset-1/3 -z-10">
      {glows.map(({ color, className, to }) => (
        <div
          key={color}
          className={`shelf-glow absolute aspect-square w-1/2 rounded-full opacity-50 ${className}`}
          style={{
            backgroundImage: `radial-gradient(circle, color-mix(in oklab, ${color} 55%, transparent), transparent 65%)`,
            ["--glow-to" as string]: to,
          }}
        />
      ))}
    </div>
  );
}

export function ShelfIntro({ onCreate }: { onCreate: () => void }) {
  const images = useStore(assets) ?? [];
  const hasImages = images.length > 0;

  return (
    <section
      className={`relative isolate grid min-h-120 overflow-hidden rounded-xl border border-line p-10 ${hasImages ? "items-end" : "place-items-center text-center"}`}
    >
      {hasImages ? <ImageWall images={images} /> : <Glow />}
      <div className={`grid max-w-lg gap-4 ${hasImages ? "" : "justify-items-center"}`}>
        <h1 className="font-serif text-[clamp(2rem,5cqi,3.5rem)] leading-[1.05] tracking-[-0.02em]">
          {hasImages ? (
            "Turn these into stories."
          ) : (
            <>
              Every story starts <em className="text-muted">somewhere.</em>
            </>
          )}
        </h1>
        <p className="text-base text-muted">
          {hasImages
            ? "Pick an image as a cover, then add a world, a character, a narrator and an opening."
            : "Build a world, choose who you are and who tells it, then press play."}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <Button autoFocus variant="accent" onClick={onCreate}>
            <HugeiconsIcon icon={Add01Icon} />
            New scenario
          </Button>
          {hasImages && (
            <Button variant="ghost" nativeButton={false} render={<Link to="/images" />}>
              Browse images
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
