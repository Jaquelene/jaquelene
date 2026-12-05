import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { IconButton } from "@jaquelene/ui/icon-button";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useEffect, useRef, useState } from "react";
import { imageModel, type NamedAsset } from "#bridge/assets.ts";
import { GeneratedFrame, placeholderSize } from "#renderer/assets/generated-frame.tsx";
import {
  type ImageDraft,
  isMade,
  type MadeDraft,
  useImageDrafts,
} from "#renderer/assets/image-drafts.ts";
import { useImageProviders } from "#renderer/assets/image-model.ts";
import { useAssistantDisplay } from "#renderer/assistant/assistant-display.ts";
import { ChatDisplayScope } from "#renderer/chats/chat-display.tsx";
import { Composer } from "#renderer/chats/composer/index.ts";
import { createDraft } from "#renderer/chats/drafts.ts";
import { MessageComposer } from "#renderer/chats/message-composer/index.ts";
import { ActionButton } from "#renderer/chats/message/action-button.tsx";
import { PromptBubble } from "#renderer/chats/message/prompt-bubble.tsx";
import { EmptyState } from "#renderer/empty-state.tsx";
import { findOption } from "#renderer/models/model-choice.ts";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

interface Props {
  references: readonly string[];
  keepLabel: string;
  canOpenPicker: boolean;
  onBack?: () => void;
  onKeep: (image: NamedAsset) => void;
}

export function ImageStudio({ references, keepLabel, canOpenPicker, onBack, onKeep }: Props) {
  const display = useAssistantDisplay();
  const providers = useImageProviders();
  const model = useSetting(imageModel);
  const selected = model.value ? findOption(providers, model.value) : undefined;
  const [draft] = useState(() => {
    const created = createDraft();
    created.imageIds.set(references);
    return created;
  });
  const { drafts, isMaking, generate, stop, keep } = useImageDrafts();
  const [basisChoice, setBasisChoice] = useState<string | null>();
  const made = drafts.filter(isMade);
  const basis = basisChoice === undefined ? made.at(-1) : made.find(({ id }) => id === basisChoice);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scroller.current;
    element?.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
  }, [drafts.length]);

  async function keepDraft(madeDraft: MadeDraft) {
    const image = await keep(madeDraft);
    if (image) onKeep(image);
  }

  return (
    <ChatDisplayScope display={display} className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3">
        {onBack && (
          <IconButton type="button" aria-label="Back to images" onClick={onBack}>
            <HugeiconsIcon icon={ArrowLeft01Icon} />
          </IconButton>
        )}
        <h2 className="font-medium first:px-2">Generate an image</h2>
      </header>
      {drafts.length === 0 ? (
        <EmptyState
          icon={AiImageIcon}
          title="Describe an image"
          hint="Try a few versions and keep the one you like."
        />
      ) : (
        <ScrollArea
          ref={scroller}
          className="min-h-0 flex-1"
          contentClassName="chat-column grid gap-8 py-5"
        >
          {drafts.map((imageDraft) => (
            <DraftTurn
              key={imageDraft.id}
              draft={imageDraft}
              isBasis={imageDraft.id === basis?.id}
              keepLabel={keepLabel}
              onBuildOn={() => setBasisChoice(imageDraft.id)}
              onKeep={(madeDraft) => void keepDraft(madeDraft)}
            />
          ))}
        </ScrollArea>
      )}
      <div className="chat-column shrink-0 pb-4">
        <MessageComposer.Root
          draft={draft}
          modelSelection={{ providers, selected, choose: model.set }}
          imageCapability="imageGeneration"
          onSend={async ({ text, imageIds, choice }) => {
            setBasisChoice(undefined);
            void generate({ choice, prompt: text, imageIds, basis });
          }}
          onStop={isMaking ? stop : undefined}
        >
          <Composer.Shell
            contentKey={basis?.id ?? null}
            header={basis && <BasisChip draft={basis} onRemove={() => setBasisChoice(null)} />}
          >
            <MessageComposer.Form>
              <MessageComposer.Images />
              <MessageComposer.Editor
                autoFocus
                label="Prompt"
                placeholder={basis ? "Describe a change…" : "Describe an image…"}
              />
              <Composer.Actions>
                {canOpenPicker && <MessageComposer.AttachImages />}
                <MessageComposer.ModelPicker />
                <MessageComposer.Send label="Generate" />
              </Composer.Actions>
            </MessageComposer.Form>
          </Composer.Shell>
        </MessageComposer.Root>
      </div>
    </ChatDisplayScope>
  );
}

interface TurnProps {
  draft: ImageDraft;
  isBasis: boolean;
  keepLabel: string;
  onBuildOn: () => void;
  onKeep: (draft: MadeDraft) => void;
}

function DraftTurn({ draft, isBasis, keepLabel, onBuildOn, onKeep }: TurnProps) {
  const { number, prompt, imageIds, basis, state } = draft;
  const name = `Attempt ${number}`;

  return (
    <div className="grid gap-3">
      <div className="grid justify-items-end gap-1">
        {basis !== null && <p className="text-muted">Changes attempt {basis}</p>}
        <PromptBubble text={prompt} imageIds={imageIds} />
      </div>
      {state._tag === "Stopped" ? (
        <p className="text-muted">Stopped</p>
      ) : state._tag === "Failed" ? (
        <p role="alert" className="text-danger">
          {state.message}
        </p>
      ) : (
        <div className="grid justify-items-start gap-1">
          <GeneratedFrame
            name={name}
            src={state._tag === "Made" ? state.url : undefined}
            size={placeholderSize}
            startsWithDots
          />
          {isMade(draft) && (
            <div
              role="group"
              aria-label={`${name} actions`}
              className="-ml-1 flex items-center gap-1"
            >
              {!isBasis && (
                <ActionButton label="Change this one" icon={PencilEdit02Icon} onClick={onBuildOn} />
              )}
              {draft.state.keptId ? (
                <span className="flex items-center gap-1 px-1 text-muted">
                  <HugeiconsIcon icon={Tick02Icon} className="size-3.5" />
                  Kept
                </span>
              ) : (
                <Button onClick={() => onKeep(draft)}>{keepLabel}</Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function BasisChip({ draft, onRemove }: { draft: MadeDraft; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-2 bg-fill py-1 pr-1 pl-1">
      <img src={draft.state.url} alt="" className="size-6 rounded object-cover" />
      <span>Changes attempt {draft.number}</span>
      <TooltipButton
        label="Start from scratch"
        className="size-6 [&_svg]:size-3.5"
        onClick={onRemove}
      >
        <HugeiconsIcon icon={Cancel01Icon} />
      </TooltipButton>
    </div>
  );
}
