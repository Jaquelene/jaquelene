import { type SyntheticEvent, useState } from "react";
import { BouncingDots, dotTile } from "#renderer/assets/bouncing-dots.tsx";
import { pictureSize } from "#renderer/assets/picture.tsx";

export const placeholderSize = pictureSize({ width: 320, height: 320 });

function markLoaded({ currentTarget }: SyntheticEvent<HTMLImageElement>) {
  currentTarget.decode().then(
    () => {
      currentTarget.dataset["loaded"] = "";
    },
    () => undefined,
  );
}

interface RevealProps {
  src: string | undefined;
  alt: string;
  startsWithDots: boolean;
  className: string;
}

function DotRevealImage({ src, alt, startsWithDots, className }: RevealProps) {
  const [showsDots, setShowsDots] = useState(startsWithDots);

  return (
    <span className="group/reveal absolute inset-0">
      {showsDots ? (
        <BouncingDots className="absolute inset-0 size-full transition-opacity duration-900 group-has-data-loaded/reveal:opacity-0" />
      ) : (
        <span className="absolute inset-0 bg-fill group-has-data-loaded/reveal:hidden" />
      )}
      {src && (
        <img
          src={src}
          alt={alt}
          decoding="async"
          onLoad={markLoaded}
          onAnimationEnd={() => setShowsDots(false)}
          className={`absolute inset-0 size-full opacity-0 data-loaded:opacity-100 ${showsDots ? "data-loaded:dot-reveal" : "transition-opacity"} ${className}`}
          style={showsDots ? dotTile : undefined}
        />
      )}
    </span>
  );
}

interface Props {
  name: string;
  src: string | undefined;
  size: ReturnType<typeof pictureSize>;
  startsWithDots: boolean;
  onOpen?: (() => void) | undefined;
}

export function GeneratedFrame({ name, src, size, startsWithDots, onOpen }: Props) {
  return (
    <button
      type="button"
      aria-label={src ? `Open “${name}”` : `Making “${name}”`}
      disabled={!onOpen}
      onClick={onOpen}
      className="relative max-w-full overflow-hidden rounded-md enabled:cursor-zoom-in"
      style={size}
    >
      <DotRevealImage
        src={src}
        alt={name}
        startsWithDots={startsWithDots}
        className="object-contain"
      />
    </button>
  );
}
