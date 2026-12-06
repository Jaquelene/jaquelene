import type { Provenance } from "#bridge/files.ts";
import { ProvenanceCard } from "#renderer/files/file-provenance.tsx";
import { UsageCard } from "#renderer/files/usage-card.tsx";

interface Props {
  fileId: string;
  provenance: Provenance | null;
}

export function FileCards({ fileId, provenance }: Props) {
  return (
    <>
      <UsageCard fileId={fileId} />
      {provenance && <ProvenanceCard provenance={provenance} />}
    </>
  );
}
