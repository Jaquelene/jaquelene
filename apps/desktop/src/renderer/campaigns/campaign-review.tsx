import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import type { CampaignStep } from "#renderer/campaigns/campaign-draft.ts";
import { RenameButton } from "#renderer/items/rename-button.tsx";

interface Props {
  title: string;
  choices: readonly { step: CampaignStep; label: string; value: string }[];
  onRename: (title: string) => void;
  onOpenStep: (step: CampaignStep) => void;
}

export function CampaignReview({ title, choices, onRename, onOpenStep }: Props) {
  return (
    <Item.Group className="min-h-66">
      <Item.Root>
        <div className="shrink-0">Name</div>
        <RenameButton noun="campaign" name={title} onRename={onRename} />
      </Item.Root>
      {choices.map(({ step, label, value }) => (
        <Item.Root key={step}>
          <div className="shrink-0">{label}</div>
          <Button
            variant="ghost"
            className="min-w-0"
            aria-label={`${label}: ${value}`}
            onClick={() => onOpenStep(step)}
          >
            <span className="truncate">{value}</span>
          </Button>
        </Item.Root>
      ))}
    </Item.Group>
  );
}
