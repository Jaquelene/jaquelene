import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { assets, assetUrl } from "#renderer/assets/assets.ts";
import { useStore } from "#renderer/store.ts";

const columnCount = 6;
const imagesPerColumn = 8;
const columnStagger = 3;
const tilePixels = 240;

const bundledImages = Object.values(
  import.meta.glob<string>("./wall/*.{jpg,png,webp}", {
    eager: true,
    import: "default",
    query: "?url",
  }),
);

const glows = [
  { color: "var(--theme-accent)", className: "top-[5%] left-[8%] [--glow-to:18%_10%]" },
  { color: "var(--theme-series-2)", className: "top-[20%] right-[6%] [--glow-to:-20%_-8%]" },
  { color: "var(--theme-series-4)", className: "bottom-0 left-[30%] [--glow-to:10%_-16%]" },
];

function toColumns(images: readonly string[]) {
  return Array.from({ length: columnCount }, (_, column) =>
    Array.from(
      { length: imagesPerColumn },
      (_, row) => images[(row + column * columnStagger) % images.length]!,
    ),
  );
}

function useWallImages() {
  const library = useStore(assets) ?? [];
  if (bundledImages.length > 0) return bundledImages;
  return library
    .toSorted((a, b) => b.createdAt - a.createdAt)
    .slice(0, columnCount * imagesPerColumn)
    .map(({ id }) => assetUrl(id, tilePixels));
}

function ImageWall({ images }: { images: readonly string[] }) {
  return (
    <div
      aria-hidden
      className="absolute inset-0 -z-10 grid scale-125 -rotate-6 grid-cols-4 gap-2.5 px-2.5 mask-b-from-0% mask-b-to-80% @3xl:grid-cols-6"
    >
      {toColumns(images).map((column, index) => (
        <div key={index} className="shelf-drift odd:[animation-direction:reverse] odd:-mt-20">
          {[...column, ...column].map((src, row) => (
            <div key={row} className="pb-2.5">
              <img src={src} alt="" decoding="async" className="w-full rounded-lg bg-fill" />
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
      {glows.map(({ color, className }) => (
        <div
          key={color}
          className={`shelf-glow absolute aspect-square w-1/2 rounded-full opacity-50 ${className}`}
          style={{
            backgroundImage: `radial-gradient(circle, color-mix(in oklab, ${color} 55%, transparent), transparent 65%)`,
          }}
        />
      ))}
    </div>
  );
}

export function ShelfIntro({ onCreate }: { onCreate: () => void }) {
  const images = useWallImages();
  const hasWall = images.length > 0;

  return (
    <section
      className={`@container relative isolate grid h-full overflow-hidden p-12 ${hasWall ? "items-end" : "place-items-center text-center"}`}
    >
      {hasWall ? <ImageWall images={images} /> : <Glow />}
      <div className={`grid max-w-lg gap-4 ${hasWall ? "" : "justify-items-center"}`}>
        <h1 className="font-serif text-[clamp(2rem,6cqi,4rem)] leading-[1.05] tracking-[-0.02em]">
          Every story starts <em className="text-muted">somewhere.</em>
        </h1>
        <p className="text-base text-muted">
          Build a world, choose who you are and who tells it, then press play.
        </p>
        <div className="mt-1">
          <Button autoFocus variant="accent" onClick={onCreate}>
            <HugeiconsIcon icon={Add01Icon} />
            New scenario
          </Button>
        </div>
      </div>
    </section>
  );
}
