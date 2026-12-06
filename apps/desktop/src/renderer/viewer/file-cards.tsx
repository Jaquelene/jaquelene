import { ProvenanceCard } from "#renderer/files/file-provenance.tsx";
import { UsageCard } from "#renderer/files/usage-card.tsx";

export function FileCards({ fileId }: { fileId: string }) {
  return (
    <>
      <UsageCard fileId={fileId} />
      <ProvenanceCard fileId={fileId} />
    </>
  );
}
