import { Button } from "@jaquelene/ui/button";
import type { ChatMessage, KnowledgeRole, KnowledgeSnapshot } from "#bridge/chats.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { knowledgeDialog } from "#renderer/chats/knowledge-dialog.tsx";
import { formatCount } from "#renderer/usage/format-usage.ts";

const roleLabels: Record<KnowledgeRole, string> = { world: "World", pc: "Your character" };
const mentionLabel = "Mentioned";

interface Props {
  messages: readonly ChatMessage[];
  pendingKnowledge: readonly KnowledgeSnapshot[];
}

function listShared(messages: readonly ChatMessage[]) {
  return messages.flatMap(({ knowledge }) => knowledge);
}

export function CampaignKnowledgeSummary({ messages, pendingKnowledge }: Props) {
  return formatCount(listShared(messages).length + pendingKnowledge.length);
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

export function CampaignKnowledgeDetails({ messages, pendingKnowledge }: Props) {
  const shared = listShared(messages);
  return (
    <>
      <KnowledgeList label="Shared with your next message" knowledge={pendingKnowledge} />
      <KnowledgeList label="Shared" knowledge={shared} />
      <p className="text-muted">Mention a document with @ to share it as it is now</p>
    </>
  );
}
