import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import RefreshIcon from "@hugeicons-pro/core-stroke-rounded/RefreshIcon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { type SubmitEvent, useState } from "react";
import { campaignSummaryInstructions, compactionSettings } from "#bridge/compaction.ts";
import { SettingItem } from "#renderer/settings/setting-item.tsx";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

function formatInstructions(custom: string | null) {
  return custom === null ? "Built-in" : "Custom";
}

export function InstructionsItem() {
  const custom = useSetting(compactionSettings.instructions).value;

  return (
    <SettingItem
      setting={compactionSettings.instructions}
      label="Summary instructions"
      description={custom === null ? "Default" : "Customized"}
      format={formatInstructions}
    >
      {({ value, set }) => <InstructionsEditor custom={value} save={set} />}
    </SettingItem>
  );
}

interface EditorProps {
  custom: string | null;
  save: (custom: string | null) => void;
}

function InstructionsEditor({ custom, save }: EditorProps) {
  const [open, setOpen] = useState(false);

  function finish(text: string | null) {
    const trimmed = text?.trim();
    save(trimmed && trimmed !== campaignSummaryInstructions ? trimmed : null);
    setOpen(false);
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit</Button>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Content className="w-160">
          <Dialog.Title>Summary instructions</Dialog.Title>
          <InstructionsForm initial={custom ?? campaignSummaryInstructions} onFinish={finish} />
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}

interface FormProps {
  initial: string;
  onFinish: (text: string | null) => void;
}

function InstructionsForm({ initial, onFinish }: FormProps) {
  const [text, setText] = useState(initial);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    onFinish(text);
  }

  return (
    <form onSubmit={submit}>
      <textarea
        aria-label="Instructions"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="block h-96 w-full resize-none border-y border-edge bg-transparent px-5 py-3 outline-none"
      />
      <Dialog.Actions className="pt-2">
        <Dialog.Action type="submit">
          <HugeiconsIcon icon={Tick02Icon} />
          Save
        </Dialog.Action>
        <Dialog.Action type="button" onClick={() => onFinish(null)}>
          <HugeiconsIcon icon={RefreshIcon} />
          Reset to default
        </Dialog.Action>
        <Dialog.Close render={<Dialog.Action />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Cancel
        </Dialog.Close>
      </Dialog.Actions>
    </form>
  );
}
