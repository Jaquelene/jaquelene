import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Kbd } from "@jaquelene/ui/kbd";
import { matchesShortcut, type Shortcut } from "@jaquelene/ui/keyboard";
import { type KeyboardEvent, type SubmitEvent, useState } from "react";
import { imageModel, type ImageRequest } from "#bridge/assets.ts";
import { useImageProviders } from "#renderer/assets/image-model.ts";
import { ImageTiles } from "#renderer/assets/image-tiles.tsx";
import { findOption } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

const generateShortcut: Shortcut = { key: "Enter", command: true };

interface Props {
  references: readonly string[];
  onBack: () => void;
  onGenerate: (request: ImageRequest) => void;
}

export function GenerateView({ references: initialReferences, onBack, onGenerate }: Props) {
  const providers = useImageProviders();
  const model = useSetting(imageModel);
  const selected = model.value ? findOption(providers, model.value) : undefined;
  const [prompt, setPrompt] = useState("");
  const [references, setReferences] = useState(initialReferences);
  const trimmedPrompt = prompt.trim();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!selected || trimmedPrompt === "") return;
    onGenerate({ choice: selected.choice, prompt: trimmedPrompt, references });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (!matchesShortcut(event.nativeEvent, generateShortcut)) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3">
        <IconButton type="button" aria-label="Back to images" onClick={onBack}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
        </IconButton>
        <h2 className="font-medium">Generate an image</h2>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
        <textarea
          aria-label="Prompt"
          placeholder="Describe the image"
          autoFocus
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          onKeyDown={handleKeyDown}
          className="block min-h-32 flex-1 resize-none bg-transparent outline-none"
        />
        <ImageTiles
          imageIds={references}
          label="Reference images"
          onRemove={(assetId) => setReferences((current) => current.filter((id) => id !== assetId))}
        />
      </div>
      <footer className="flex shrink-0 items-center gap-2 border-t border-line p-3">
        <ModelPicker modelSelection={{ providers, selected, choose: model.set }} />
        <Button type="button" variant="ghost" className="ml-auto" onClick={onBack}>
          Back
        </Button>
        <Button type="submit" disabled={!selected || trimmedPrompt === ""}>
          Generate
          <Kbd shortcut={generateShortcut} />
        </Button>
      </footer>
    </form>
  );
}
