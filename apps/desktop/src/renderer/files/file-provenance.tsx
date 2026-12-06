import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ChatKind } from "#bridge/chats.ts";
import type { Provenance } from "#bridge/files.ts";
import { assistantChatLink } from "#renderer/assistant/assistant-chats.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { ImageTiles } from "#renderer/images/image-tiles.tsx";
import { useModelName } from "#renderer/providers/providers.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";

const chatLinks = {
  assistant: assistantChatLink,
  campaign: campaignLink,
} satisfies Record<ChatKind, (chatId: string) => unknown>;

function useProvenance(fileId: string) {
  const [loaded, setLoaded] = useState<{ fileId: string; provenance: Provenance | null }>();

  useEffect(() => {
    let isCurrent = true;
    callBackend((backend) => backend.GetFileProvenance({ id: fileId })).then(
      (provenance) => {
        if (isCurrent) setLoaded({ fileId, provenance });
      },
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [fileId]);

  return loaded?.fileId === fileId ? loaded.provenance : null;
}

export function ProvenanceCard({ fileId }: { fileId: string }) {
  const provenance = useProvenance(fileId);
  const model = useModelName(provenance?.provider ?? null, provenance?.model ?? null);
  if (!provenance) return null;
  const { chat, prompt, referenceIds } = provenance;

  return (
    <PanelCard>
      <h3 className="text-muted">Generation</h3>
      {(chat || model) && (
        <dl className="grid gap-2">
          {chat && (
            <PanelRow label="Chat" className="truncate">
              <Link {...chatLinks[chat.kind](chat.id)} className="hover:underline">
                {chat.title}
              </Link>
            </PanelRow>
          )}
          {model && <PanelRow label="Model">{model}</PanelRow>}
        </dl>
      )}
      {prompt && <p className="whitespace-pre-wrap text-muted select-text">{prompt}</p>}
      <ImageTiles imageIds={referenceIds} label="Reference images" />
    </PanelCard>
  );
}
