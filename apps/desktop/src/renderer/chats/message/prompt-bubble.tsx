import { Markdown } from "@jaquelene/markdown";
import { ImageTiles } from "#renderer/assets/image-tiles.tsx";
import { renderCopyCodeButton } from "#renderer/chats/message/action-button.tsx";
import { renderDocumentLink } from "#renderer/documents/document-link.tsx";

interface Props {
  text: string;
  imageIds: readonly string[];
}

export function PromptBubble({ text, imageIds }: Props) {
  return (
    <div className="ml-auto grid w-fit max-w-[80%] justify-items-end gap-2">
      <ImageTiles imageIds={imageIds} label="Attached images" isNumbered className="justify-end" />
      {text !== "" && (
        <div className="rounded-2xl bg-bubble px-3.5 py-2 chat-text">
          <Markdown
            text={text}
            renderLink={renderDocumentLink}
            renderCodeAction={renderCopyCodeButton}
          />
        </div>
      )}
    </div>
  );
}
