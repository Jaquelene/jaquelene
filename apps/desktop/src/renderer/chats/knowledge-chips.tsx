import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Chip } from "@jaquelene/ui/chip";
import type { KnowledgeSnapshot } from "#bridge/chats.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { knowledgeDialog } from "#renderer/chats/knowledge-dialog.tsx";

interface Props {
  knowledge: readonly KnowledgeSnapshot[];
  reused?: readonly KnowledgeSnapshot[];
  align: "start" | "end";
}

function KnowledgeChip({ snapshot, isReused }: { snapshot: KnowledgeSnapshot; isReused: boolean }) {
  return (
    <Chip
      icon={<HugeiconsIcon icon={FileTextIcon} />}
      label={getDocumentName(snapshot)}
      title={isReused ? "Already shared, unchanged" : undefined}
      className={isReused ? "h-6 text-muted" : "h-6"}
      render={<button type="button" onClick={() => knowledgeDialog.openWithPayload(snapshot)} />}
    />
  );
}

export function KnowledgeChips({ knowledge, reused = [], align }: Props) {
  if (knowledge.length === 0 && reused.length === 0) return null;
  return (
    <div className={`mb-1.5 flex flex-wrap gap-1 ${align === "end" ? "justify-end" : ""}`}>
      {knowledge.map((snapshot, index) => (
        <KnowledgeChip
          key={`${index}:${snapshot.documentId}`}
          snapshot={snapshot}
          isReused={false}
        />
      ))}
      {reused.map((snapshot) => (
        <KnowledgeChip key={`reused:${snapshot.documentId}`} snapshot={snapshot} isReused />
      ))}
    </div>
  );
}
