import { usePlaceholderArt } from "@jaquelene/ui/placeholder-art";
import type { ArtworkOwner, ArtworkSlot } from "#bridge/scenarios.ts";
import { imageUrl } from "#renderer/images/images.ts";

const fallbacks: Record<ArtworkSlot, readonly ArtworkSlot[]> = {
  coverId: ["coverId", "bannerId", "iconId"],
  bannerId: ["bannerId", "coverId", "iconId"],
  iconId: ["iconId", "coverId", "bannerId"],
};

const sizes = {
  small: { className: "relative size-5 shrink-0 rounded", pixels: 20 },
  fill: { className: "absolute inset-0 size-full", pixels: 480 },
};

interface Props {
  owner: ArtworkOwner;
  slot: ArtworkSlot;
  size: keyof typeof sizes;
}

interface PlaceholderProps {
  owner: ArtworkOwner;
  slot: ArtworkSlot;
  className: string;
}

function PlaceholderArt({ owner, slot, className }: PlaceholderProps) {
  const initial = slot === "iconId" ? owner.title.trim().charAt(0).toUpperCase() : "";

  return (
    <div
      aria-hidden
      className={`art-grain @container grid place-items-center overflow-hidden bg-cover bg-center ${className}`}
      style={{ backgroundImage: usePlaceholderArt(owner.id) }}
    >
      {initial && (
        <span className="text-[55cqi] leading-none font-semibold text-white/90 [text-shadow:0_1px_6px_rgb(0_0_0/0.3)]">
          {initial}
        </span>
      )}
    </div>
  );
}

export function ScenarioArt({ owner, slot, size }: Props) {
  const { className, pixels } = sizes[size];
  const imageId = fallbacks[slot].map((key) => owner[key]).find(Boolean);

  if (imageId) {
    return (
      <img
        src={imageUrl(imageId, pixels)}
        alt=""
        decoding="async"
        className={`object-cover ${className}`}
      />
    );
  }

  return <PlaceholderArt owner={owner} slot={slot} className={className} />;
}
