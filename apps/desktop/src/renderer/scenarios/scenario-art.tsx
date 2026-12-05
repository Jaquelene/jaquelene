import type { ArtworkSlot, ScenarioArtwork } from "#bridge/scenarios.ts";
import { assetUrl } from "#renderer/assets/assets.ts";
import { placeholderArt } from "#renderer/scenarios/placeholder-art.ts";

const fallbacks: Record<ArtworkSlot, readonly ArtworkSlot[]> = {
  coverId: ["coverId", "bannerId", "iconId"],
  bannerId: ["bannerId", "coverId", "iconId"],
  iconId: ["iconId", "coverId", "bannerId"],
};

const sizes = {
  small: { className: "relative size-5 shrink-0 rounded", pixels: 20 },
  fill: { className: "absolute inset-0 size-full", pixels: 480 },
};

export interface ArtworkOwner extends Partial<ScenarioArtwork> {
  id: string;
  title: string;
}

interface Props {
  owner: ArtworkOwner;
  slot: ArtworkSlot;
  size: keyof typeof sizes;
}

export function ScenarioArt({ owner, slot, size }: Props) {
  const { className, pixels } = sizes[size];
  const assetId = fallbacks[slot].map((key) => owner[key]).find(Boolean);

  if (assetId) {
    return (
      <img
        src={assetUrl(assetId, pixels)}
        alt=""
        decoding="async"
        className={`object-cover ${className}`}
      />
    );
  }

  const initial = slot === "iconId" ? owner.title.trim().charAt(0).toUpperCase() : "";

  return (
    <div
      aria-hidden
      className={`art-grain @container grid place-items-center overflow-hidden bg-cover bg-center ${className}`}
      style={{ backgroundImage: placeholderArt(owner.id) }}
    >
      {initial && (
        <span className="font-serif text-[60cqi] leading-none text-white/90 [text-shadow:0_1px_6px_rgb(0_0_0/0.3)]">
          {initial}
        </span>
      )}
    </div>
  );
}
