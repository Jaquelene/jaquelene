import { Item } from "@jaquelene/ui/item";
import { Link } from "@tanstack/react-router";
import type { ChatKind } from "#bridge/chats.ts";
import type { Provenance } from "#bridge/images.ts";
import type { Provider } from "#bridge/providers.ts";
import { assistantChatLink } from "#renderer/assistant/assistant-chats.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { ImageTiles } from "#renderer/images/image-tiles.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";

const chatLinks = {
  assistant: assistantChatLink,
  campaign: campaignLink,
} satisfies Record<ChatKind, (chatId: string) => unknown>;

function modelName(list: readonly Provider[], provider: string | null, model: string) {
  const models = list.find(({ id }) => id === provider)?.models;
  return (models?._tag === "Ready" && models.models.find(({ id }) => id === model)?.name) || model;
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
              <Link
                {...chatLinks[chat.kind](chat.id)}
                className="truncate text-muted hover:text-foreground"
              >
                {chat.title}
              </Link>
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
