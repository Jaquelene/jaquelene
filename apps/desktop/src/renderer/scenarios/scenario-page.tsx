import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { Equal } from "effect";
import { useEffect, useState } from "react";
import type { Scenario } from "#bridge/scenarios.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { createAutosavedStore } from "#renderer/autosave.ts";
import { DocumentPicker } from "#renderer/documents/document-picker.tsx";
import { documents, saveDocuments } from "#renderer/documents/documents.ts";
import { ScenarioArtworkField } from "#renderer/scenarios/scenario-artwork-field.tsx";
import {
  forgetDraftScenario,
  isBlankScenario,
  saveScenario,
  scenarioPieces,
  scenarios,
} from "#renderer/scenarios/scenarios.ts";
import { usePlayScenario } from "#renderer/scenarios/use-play-scenario.ts";
import { useStore } from "#renderer/store.ts";

export function ScenarioPage({ loadedScenario }: { loadedScenario: Scenario }) {
  const [store] = useState(() => createAutosavedStore(loadedScenario, saveScenario));
  const scenario = useStore(store);
  const allScenarios = useStore(scenarios) ?? [];
  const saved = allScenarios.find(({ id }) => id === scenario.id);
  const others = allScenarios.filter(({ id }) => id !== scenario.id);
  const allDocuments = useStore(documents) ?? [];
  const chosenIds = scenarioPieces.map(({ key }) => scenario[key]);
  const { isStarting, play } = usePlayScenario();

  useEffect(() => () => forgetDraftScenario(scenario.id), [scenario.id]);

  useEffect(() => {
    if (saved && store.saveStatus.get() === "saved" && !Equal.equals(saved, store.get())) {
      store.receive(saved);
    }
  }, [saved, store]);

  function update(changes: Partial<Scenario>) {
    store.set({ ...store.get(), ...changes });
  }

  async function saveAll() {
    await saveDocuments();
    if (store.saveStatus.get() !== "saved") await store.save();
    if (store.saveStatus.get() === "failed") throw new Error("The scenario couldn’t be saved");
  }

  return (
    <ItemPage>
      <Item.Sections className="my-auto grid-cols-1">
        <ScenarioArtworkField
          scenario={scenario}
          onChange={(slot, assetId) => update({ [slot]: assetId })}
        />
        <div className="grid gap-1 px-4">
          <input
            autoFocus={scenario.title === ""}
            aria-label="Title"
            className="bg-transparent text-xl font-semibold outline-none"
            placeholder="Name your scenario"
            value={scenario.title}
            onChange={(event) => update({ title: event.currentTarget.value })}
          />
          <textarea
            aria-label="Description"
            className="field-sizing-content resize-none bg-transparent text-muted outline-none"
            placeholder="What it’s about"
            value={scenario.description}
            onChange={(event) => update({ description: event.currentTarget.value })}
          />
        </div>
        <Item.Group>
          {scenarioPieces.map((piece) => (
            <Item.Root key={piece.key}>
              <Item.Content>
                <div>{piece.label}</div>
                <Item.Description>{piece.description}</Item.Description>
              </Item.Content>
              <DocumentPicker
                label={piece.label}
                selected={allDocuments.find(({ id }) => id === scenario[piece.key])}
                documents={allDocuments.filter(({ id }) => !chosenIds.includes(id))}
                usedIds={new Set(others.map((other) => other[piece.key]))}
                onSelect={(documentId) => update({ [piece.key]: documentId })}
              />
            </Item.Root>
          ))}
        </Item.Group>
        <Button
          variant="accent"
          className="justify-self-start"
          disabled={isStarting || isBlankScenario(scenario)}
          onClick={() => void play(scenario.id, saveAll)}
        >
          Play
        </Button>
      </Item.Sections>
    </ItemPage>
  );
}
