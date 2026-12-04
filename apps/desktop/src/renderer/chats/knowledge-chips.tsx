import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Chip } from "@jaquelene/ui/chip";
import type { KnowledgeSnapshot } from "#bridge/chats.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { knowledgeDialog } from "#renderer/chats/knowledge-dialog.tsx";

interface Props {
  knowledge: readonly KnowledgeSnapshot[];
  align: "start" | "end";
}

export function KnowledgeChips({ knowledge, align }: Props) {
  if (knowledge.length === 0) return null;
  return (
    <div className={`mb-1.5 flex flex-wrap gap-1 ${align === "end" ? "justify-end" : ""}`}>
      {knowledge.map((snapshot, index) => (
        <Chip
          key={`${index}:${snapshot.documentId}`}
          icon={<HugeiconsIcon icon={FileTextIcon} />}
          label={getDocumentName(snapshot)}
          className="h-6"
          render={
            <button type="button" onClick={() => knowledgeDialog.openWithPayload(snapshot)} />
          }
        />
      ))}
    </div>
  );
}
