import { DotRevealImage } from "#renderer/assets/dot-reveal-image.tsx";
import { pictureSize } from "#renderer/assets/picture.tsx";

export const placeholderSize = pictureSize({ width: 320, height: 320 });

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
