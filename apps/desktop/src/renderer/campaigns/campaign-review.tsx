import { Markdown } from "@jaquelene/markdown";
import { Item } from "@jaquelene/ui/item";
import { type ReactNode, useEffect, useState } from "react";
import type { CampaignPreview, CampaignSetup } from "#bridge/campaigns.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { RenameButton } from "#renderer/items/rename-button.tsx";

const charactersPerToken = 4;

function formatSize({ noteCount, characterCount }: CampaignPreview) {
  const tokens = formatTokens(Math.ceil(characterCount / charactersPerToken));
  return `${noteCount} ${noteCount === 1 ? "note" : "notes"} · about ${tokens} tokens`;
}

interface Props {
  title: string;
  setup: CampaignSetup;
  choices: readonly { label: string; name: string | undefined }[];
  onRename: (title: string) => void;
}

export function CampaignReview({ title, setup, choices, onRename }: Props) {
  const preview = useCampaignPreview(setup);

  return (
    <>
      <Item.Group>
        <Row label="Name">
          <RenameButton
            className="-mr-2.5 min-w-0"
            noun="campaign"
            name={title}
            onRename={onRename}
          />
        </Row>
        {choices.map(({ label, name }) => (
          <Row key={label} label={label}>
            <span className="truncate text-muted">{name ?? "None"}</span>
          </Row>
        ))}
        {preview && preview.noteCount > 0 && (
          <Row label="Background" description="Sent with every message">
            <span className="text-right text-muted">{formatSize(preview)}</span>
          </Row>
        )}
      </Item.Group>
      {preview?.opening && (
        <Item.Section>
          <Item.SectionTitle>Opening</Item.SectionTitle>
          <Item.Group>
            <Markdown className="py-4 chat-text select-text" text={preview.opening} />
          </Item.Group>
        </Item.Section>
      )}
    </>
  );
}

interface RowProps {
  label: string;
  description?: string;
  children: ReactNode;
}

function Row({ label, description, children }: RowProps) {
  return (
    <Item.Root>
      <Item.Content className="shrink-0">
        <div>{label}</div>
        {description && <Item.Description>{description}</Item.Description>}
      </Item.Content>
      <Item.Control className="min-w-0 shrink">{children}</Item.Control>
    </Item.Root>
  );
}

function useCampaignPreview({ scenarioId, instructionsId, firstSceneId }: CampaignSetup) {
  const [preview, setPreview] = useState<CampaignPreview>();

  useEffect(() => {
    const controller = new AbortController();
    const setup = { scenarioId, instructionsId, firstSceneId };
    callBackend((backend) => backend.PreviewCampaign(setup), controller.signal).then(
      setPreview,
      () => {
        if (!controller.signal.aborted) setPreview(undefined);
      },
    );
    return () => controller.abort();
  }, [scenarioId, instructionsId, firstSceneId]);

  return preview;
}
