import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import CurtainsIcon from "@hugeicons-pro/core-stroke-rounded/CurtainsIcon";
import PlayIcon from "@hugeicons-pro/core-stroke-rounded/PlayIcon";
import ScrollTextIcon from "@hugeicons-pro/core-stroke-rounded/ScrollTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { type RefObject, useState } from "react";
import type { CampaignSetup } from "#bridge/campaigns.ts";
import { getNoteName } from "#bridge/notes.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { NotePicker } from "#renderer/campaigns/note-picker.tsx";
import { useCampaignPreview } from "#renderer/campaigns/use-campaign-preview.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { notes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const charactersPerToken = 4;

interface Props {
  premiseId: string;
  setups: readonly CampaignSetup[];
  playRef: RefObject<HTMLButtonElement | null>;
}

export function PlayForm({ premiseId, setups, playRef }: Props) {
  const navigate = useNavigate();
  const [setup, setSetup] = useState(
    () =>
      setups.find((saved) => saved.premiseId === premiseId) ?? {
        premiseId,
        instructionsId: null,
        firstSceneId: null,
      },
  );
  const [isStarting, setIsStarting] = useState(false);
  const preview = useCampaignPreview(setup);
  const { instructionsId, firstSceneId } = setup;
  const otherNotes = (useStore(notes) ?? []).filter(({ id }) => id !== premiseId);

  async function start() {
    setIsStarting(true);
    try {
      const { id: chatId } = await callBackend((backend) => backend.StartCampaign(setup));
      await navigate({ to: "/chats/$chatId", params: { chatId } });
    } catch {
      setIsStarting(false);
      toasts.add({ title: "Couldn’t start the campaign" });
    }
  }

  return (
    <>
      <Dialog.Actions>
        <NotePicker
          label="Instructions"
          icon={ScrollTextIcon}
          notes={otherNotes.filter(({ id }) => id !== firstSceneId)}
          usedIds={new Set(setups.map((saved) => saved.instructionsId))}
          selectedId={instructionsId}
          onSelect={(id) => setSetup({ ...setup, instructionsId: id })}
        />
        <NotePicker
          label="First scene"
          icon={CurtainsIcon}
          notes={otherNotes.filter(({ id }) => id !== instructionsId)}
          usedIds={new Set(setups.map((saved) => saved.firstSceneId))}
          selectedId={firstSceneId}
          onSelect={(id) => setSetup({ ...setup, firstSceneId: id })}
        />
      </Dialog.Actions>
      {preview && (
        <section className="grid grid-cols-1 gap-2 px-5 pt-2 pb-4">
          <div className="grid gap-0.5">
            <h3 className="font-medium">Included notes</h3>
            <p className="text-muted">
              {`About ${formatTokens(Math.ceil(preview.characterCount / charactersPerToken))} tokens, sent with every message`}
            </p>
          </div>
          <ScrollArea className="max-h-40">
            <ul className="flex flex-wrap gap-1">
              {preview.notes.map((note) => (
                <li key={note.id} className="max-w-full truncate rounded-full bg-fill px-2 py-0.5">
                  {getNoteName(note)}
                </li>
              ))}
            </ul>
          </ScrollArea>
        </section>
      )}
      <Dialog.Actions>
        <Dialog.Action ref={playRef} disabled={isStarting} onClick={() => void start()}>
          <HugeiconsIcon icon={PlayIcon} />
          Play
        </Dialog.Action>
        <Dialog.Close render={<Dialog.Action />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Cancel
        </Dialog.Close>
      </Dialog.Actions>
    </>
  );
}
