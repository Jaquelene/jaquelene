import type { ArtworkSlot } from "#bridge/scenarios.ts";
import { imagePicker } from "#renderer/assets/image-picker.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { updateScenario } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  slot: ArtworkSlot;
  label: string;
  className: string;
}

export function ArtworkButton({ slot, label, className }: Props) {
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);
  const assetId = scenario[slot];
  const name = label.toLowerCase();

  function choose() {
    imagePicker.openWithPayload({
      title: `Choose ${name}`,
      action: `Use as ${name}`,
      selectedId: assetId ?? undefined,
      onPick: ({ id }) => updateScenario(openScenario, { [slot]: id }),
      remove: assetId
        ? { label: `Remove ${name}`, run: () => updateScenario(openScenario, { [slot]: null }) }
        : undefined,
    });
  }

  return (
    <button
      type="button"
      aria-label={`${assetId ? "Change" : "Add"} ${name}`}
      className={`relative block overflow-hidden outline-2 -outline-offset-2 outline-transparent hover:outline-placeholder focus-visible:outline-muted ${className}`}
      onClick={choose}
    >
      <ScenarioArt owner={scenario} slot={slot} size="fill" />
    </button>
  );
}
