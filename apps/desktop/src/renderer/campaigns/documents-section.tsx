import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import HelpCircleIcon from "@hugeicons-pro/core-stroke-rounded/HelpCircleIcon";
import Wrench01Icon from "@hugeicons-pro/core-stroke-rounded/Wrench01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Chip } from "@jaquelene/ui/chip";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Item } from "@jaquelene/ui/item";
import { Popover } from "@jaquelene/ui/popover";
import { Fragment } from "react";
import { narratorReadsLinkedDocuments } from "#bridge/campaigns.ts";
import { SettingSwitch } from "#renderer/settings/setting-item.tsx";

const exampleChain = ["World", "The Ember Guild", "Guildmaster Ryn"];

function DocumentChip({ name }: { name: string }) {
  return <Chip icon={<HugeiconsIcon icon={FileTextIcon} />} label={name} />;
}

function HowItWorks() {
  return (
    <Popover.Root>
      <Popover.Trigger render={<IconButton aria-label="How it works" />}>
        <HugeiconsIcon icon={HelpCircleIcon} />
      </Popover.Trigger>
      <Popover.Content aria-label="How the narrator reads linked documents" className="w-80">
        <p className="flex flex-wrap items-center gap-1.5">
          {exampleChain.map((name, index) => (
            <Fragment key={name}>
              {index > 0 && <span className="text-muted">links to</span>}
              <DocumentChip name={name} />
            </Fragment>
          ))}
        </p>
        <p>When the guild comes up, the narrator reads it and can keep following its links.</p>
        <p className="text-muted">Documents nothing links to stay private.</p>
        <p className="text-muted">
          Works with models that show{" "}
          <HugeiconsIcon icon={Wrench01Icon} className="inline size-3.5 align-[-2px]" /> in the
          model picker.
        </p>
      </Popover.Content>
    </Popover.Root>
  );
}

export function DocumentsSection() {
  return (
    <Item.Section>
      <Item.SectionTitle>Documents</Item.SectionTitle>
      <Item.Group>
        <SettingSwitch
          setting={narratorReadsLinkedDocuments}
          label="Narrator reads linked documents"
          description="Opens documents your world, PC and mentions link to"
        >
          <HowItWorks />
        </SettingSwitch>
      </Item.Group>
    </Item.Section>
  );
}
