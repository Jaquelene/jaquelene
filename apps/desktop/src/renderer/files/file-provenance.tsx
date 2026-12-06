import { Item } from "@jaquelene/ui/item";
import { Link } from "@tanstack/react-router";
import type { ChatKind } from "#bridge/chats.ts";
import type { Provenance } from "#bridge/files.ts";
import type { Provider } from "#bridge/providers.ts";
import { assistantChatLink } from "#renderer/assistant/assistant-chats.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { ImageTiles } from "#renderer/images/image-tiles.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { useStore } from "#renderer/store.ts";

const chatLinks = {
  assistant: assistantChatLink,
  campaign: campaignLink,
} satisfies Record<ChatKind, (chatId: string) => unknown>;

function modelName(list: readonly Provider[], provider: string | null, model: string) {
  const models = list.find(({ id }) => id === provider)?.models;
  return (models?._tag === "Ready" && models.models.find(({ id }) => id === model)?.name) || model;
}

function ChatLink({ chat }: { chat: NonNullable<Provenance["chat"]> }) {
  return (
    <Link {...chatLinks[chat.kind](chat.id)} className="truncate text-muted hover:text-foreground">
      {chat.title}
    </Link>
  );
}

export function ProvenanceCard({ provenance }: { provenance: Provenance }) {
  const { chat, provider, model } = provenance;
  const list = useStore(providers) ?? [];
  if (chat === null && model === null) return null;

  return (
    <PanelCard>
      <h3 className="text-muted">Generated</h3>
      <dl className="grid gap-2">
        {chat && (
          <PanelRow label="Chat" className="min-w-0">
            <ChatLink chat={chat} />
          </PanelRow>
        )}
        {model && <PanelRow label="Model">{modelName(list, provider, model)}</PanelRow>}
      </dl>
    </PanelCard>
  );
}

export function FileProvenance({ provenance }: { provenance: Provenance }) {
  const { chat, provider, model, prompt, referenceIds } = provenance;
  const list = useStore(providers) ?? [];
  const hasRows = chat !== null || model !== null || prompt !== null;
  if (!hasRows && referenceIds.length === 0) return null;

  return (
    <Item.Section>
      <Item.SectionTitle>Generation</Item.SectionTitle>
      {hasRows && (
        <Item.Group>
          {chat && (
            <Item.Root>
              Chat
              <ChatLink chat={chat} />
            </Item.Root>
          )}
          {model && (
            <Item.Root>
              Model
              <span className="text-muted">{modelName(list, provider, model)}</span>
            </Item.Root>
          )}
          {prompt && (
            <Item.Root className="grid justify-stretch gap-1">
              Prompt
              <p className="whitespace-pre-wrap text-muted select-text">{prompt}</p>
            </Item.Root>
          )}
        </Item.Group>
      )}
      <ImageTiles imageIds={referenceIds} label="Reference images" />
    </Item.Section>
  );
}
