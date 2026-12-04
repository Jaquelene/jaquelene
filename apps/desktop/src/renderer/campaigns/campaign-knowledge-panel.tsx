import { Button } from "@jaquelene/ui/button";
import type { KnowledgeRole, KnowledgeSnapshot } from "#bridge/chats.ts";
import { getDocumentName } from "#bridge/documents.ts";
import type { LiveChatKnowledge } from "#renderer/chats/chat-knowledge.ts";
import { knowledgeDialog } from "#renderer/chats/knowledge-dialog.tsx";
import { useStore } from "#renderer/store.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const roleLabels: Record<KnowledgeRole, string> = { world: "World", character: "Your character" };
const mentionLabel = "Mentioned";

interface Props {
  knowledge: LiveChatKnowledge;
}

export function CampaignKnowledgeSummary({ knowledge }: Props) {
  const current = useStore(knowledge);
  return current && formatCount(current.shared.length + current.pending.length);
}

function KnowledgeList({
  label,
  knowledge,
}: {
  label: string;
  knowledge: readonly KnowledgeSnapshot[];
}) {
  if (knowledge.length === 0) return null;
  return (
    <section>
      <h3 className="text-muted">{label}</h3>
      <ul className="-mx-2.5 grid">
        {knowledge.map((snapshot, index) => (
          <li key={`${index}:${snapshot.documentId}`}>
            <Button
              variant="ghost"
              className="w-full justify-between"
              onClick={() => knowledgeDialog.openWithPayload(snapshot)}
            >
              <span className="truncate">{getDocumentName(snapshot)}</span>
              <span className="shrink-0 text-muted">
                {snapshot.role ? roleLabels[snapshot.role] : mentionLabel}
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CampaignKnowledgeDetails({ knowledge }: Props) {
  const current = useStore(knowledge);
  return (
    <>
      <KnowledgeList label="Shared with your next message" knowledge={current?.pending ?? []} />
      <KnowledgeList label="Shared" knowledge={current?.shared ?? []} />
      <p className="text-muted">Mention a document with @ to share it as it is now</p>
    </>
  );
}
