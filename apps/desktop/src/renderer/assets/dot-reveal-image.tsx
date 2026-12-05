import { type SyntheticEvent, useState } from "react";
import { BouncingDots, dotTile } from "#renderer/assets/bouncing-dots.tsx";

function markLoaded({ currentTarget }: SyntheticEvent<HTMLImageElement>) {
  currentTarget.decode().then(
    () => {
      currentTarget.dataset["loaded"] = "";
    },
    () => undefined,
  );
}

interface Props {
  src: string | undefined;
  alt: string;
  startsWithDots: boolean;
  className: string;
  onRevealed?: () => void;
}

export function DotRevealImage({ src, alt, startsWithDots, className, onRevealed }: Props) {
  const [showsDots, setShowsDots] = useState(startsWithDots);

  function finishReveal() {
    setShowsDots(false);
    onRevealed?.();
  }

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
          onAnimationEnd={finishReveal}
          className={`absolute inset-0 size-full opacity-0 data-loaded:opacity-100 ${showsDots ? "data-loaded:dot-reveal" : "transition-opacity"} ${className}`}
          style={showsDots ? dotTile : undefined}
        />
      )}
    </span>
  );
}
