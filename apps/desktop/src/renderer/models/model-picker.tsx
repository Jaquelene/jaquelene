import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Popover } from "@jaquelene/ui/popover";
import { type RefObject, useEffect, useEffectEvent, useRef } from "react";
import type { ModelChoice, Provider } from "#bridge/providers.ts";
import { useFavoriteModels } from "#renderer/models/favorite-models.ts";
import { effortLabels } from "#renderer/models/format-model.ts";
import { ModelBrowser } from "#renderer/models/model-browser.tsx";
import { findOption, isSameModel, type ModelOption } from "#renderer/models/model-choice.ts";
import { ReasoningList } from "#renderer/models/reasoning-list.tsx";
import { ProviderLogo } from "#renderer/providers/provider-logo.tsx";

const shortcutCount = 9;

interface Props {
  providers: readonly Provider[];
  selected: ModelOption | undefined;
  onChoose: (choice: ModelChoice) => void;
  finalFocus: RefObject<HTMLElement | null>;
}

export function ModelPicker({ providers, selected, onChoose, finalFocus }: Props) {
  const search = useRef<HTMLInputElement>(null);
  const { favorites } = useFavoriteModels();
  const shortcuts = favorites
    .flatMap((favorite) => findOption(providers, favorite)?.choice ?? [])
    .slice(0, shortcutCount);

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const choice = shortcuts[Number(event.key) - 1];
    if (!choice) return;
    event.preventDefault();
    onChoose(choice);
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleShortcut(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={selected ? `Model: ${selected.model.name}` : "Choose a model"}
        className="flex h-7 min-w-0 items-center gap-1.5 rounded-full px-2.5 text-xs text-muted hover:bg-hover hover:text-foreground data-popup-open:bg-hover data-popup-open:text-foreground"
      >
        {selected ? <SelectedModel option={selected} /> : <NoModel providers={providers} />}
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0" />
      </Popover.Trigger>
      <Popover.Content
        side="top"
        align="end"
        aria-label="Models"
        initialFocus={search}
        finalFocus={finalFocus}
        className="flex h-96 max-h-(--available-height) w-176 max-w-(--available-width) gap-0 overflow-hidden p-0"
      >
        <ModelBrowser
          providers={providers}
          selected={selected}
          onChoose={onChoose}
          searchRef={search}
          getFavoriteShortcut={(choice) => {
            const index = shortcuts.findIndex((shortcut) => isSameModel(shortcut, choice));
            return index === -1 ? undefined : `⌘${index + 1}`;
          }}
        />
        {selected && <ReasoningList selected={selected} onChoose={onChoose} />}
      </Popover.Content>
    </Popover.Root>
  );
}

function SelectedModel({ option: { model, choice } }: { option: ModelOption }) {
  return (
    <>
      <ProviderLogo id={choice.provider} />
      <span className="truncate">{model.name}</span>
      {choice.effort && <span className="shrink-0 opacity-70">{effortLabels[choice.effort]}</span>}
    </>
  );
}

function NoModel({ providers }: { providers: readonly Provider[] }) {
  if (providers.some(({ models }) => models._tag === "Ready")) return "Choose a model";
  if (providers.every(({ models }) => models._tag === "Disconnected" || models._tag === "Failed")) {
    return providers.length > 0 ? "Connect a provider" : null;
  }
  return <span className="shimmer-text">Loading models…</span>;
}
