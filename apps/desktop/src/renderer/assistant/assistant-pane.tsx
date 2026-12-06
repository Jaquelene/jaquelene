import { CatchBoundary } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { LoadError } from "#renderer/app-shell/load-error.tsx";
import { AssistantPanel } from "#renderer/assistant/assistant-panel.tsx";
import { attachmentKey } from "#renderer/assistant/attachment.ts";

export function AssistantPane(props: ComponentProps<typeof AssistantPanel>) {
  const key = attachmentKey(props.attachment.target);

  return (
    <CatchBoundary
      getResetKey={() => key}
      errorComponent={({ error, reset }) => (
        <LoadError label="Couldn’t open the assistant" error={error} onRetry={reset} />
      )}
    >
      <AssistantPanel key={key} {...props} />
    </CatchBoundary>
  );
}
