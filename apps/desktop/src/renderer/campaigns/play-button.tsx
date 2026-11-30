import PlayIcon from "@hugeicons-pro/core-stroke-rounded/PlayIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { toasts } from "@jaquelene/ui/toast";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useRef, useState } from "react";
import type { CampaignSetup } from "#bridge/campaigns.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { PlayForm } from "#renderer/campaigns/play-form.tsx";
import type { ListItem } from "#renderer/items/list-item.ts";
import { saveNotes } from "#renderer/notes/notes.ts";

export function PlayButton({ id, name }: ListItem) {
  const [isOpen, setIsOpen] = useState(false);
  const [setups, setSetups] = useState<readonly CampaignSetup[]>([]);
  const button = useRef<HTMLButtonElement>(null);
  const play = useRef<HTMLButtonElement>(null);

  async function open() {
    try {
      await saveNotes();
    } catch {
      toasts.add({ title: "Couldn’t save your notes. Try again." });
      return;
    }

    try {
      setSetups(await callBackend((backend) => backend.GetCampaignSetups()));
      setIsOpen(true);
    } catch {
      toasts.add({ title: "Couldn’t load your choices" });
    }
  }

  return (
    <>
      <TooltipButton ref={button} label="Play" side="bottom" onClick={() => void open()}>
        <HugeiconsIcon icon={PlayIcon} />
      </TooltipButton>
      <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
        <Dialog.Content initialFocus={play} finalFocus={button}>
          <Dialog.Title>
            <span className="truncate">{`Play ${name}`}</span>
          </Dialog.Title>
          <PlayForm premiseId={id} setups={setups} playRef={play} />
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
