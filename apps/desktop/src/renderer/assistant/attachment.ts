import type { IconSvgElement } from "@hugeicons/react";
import type { AssistantAttachment } from "#bridge/assistant.ts";

export interface Attachment {
  readonly target: AssistantAttachment;
  readonly name: string;
  readonly icon: IconSvgElement;
  readonly persist?: () => Promise<void>;
}

export function attachmentKey(target: AssistantAttachment) {
  return `${target._tag}:${target.id}`;
}
