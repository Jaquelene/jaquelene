import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { insertLink, type Trigger } from "@jaquelene/markdown/editor";
import { toasts } from "@jaquelene/ui/toast";
import { useContext, useState } from "react";
import { defaultDocumentName, getDocumentName, getDocumentUrl } from "#bridge/documents.ts";
import {
  DocumentSourceContext,
  useLinkableSummaries,
} from "#renderer/documents/document-source.ts";
import { createDocument, librarySource } from "#renderer/documents/documents.ts";
import { EditingDocumentId } from "#renderer/documents/editing-document-id.ts";
import { type Choice, TriggerMenu } from "#renderer/editor/trigger-menu.tsx";
import { search } from "#renderer/search.ts";

export function DocumentLinkMenu({ trigger }: { trigger: Trigger }) {
  const [isNaming, setIsNaming] = useState(false);
  const editingId = useContext(EditingDocumentId);
  const source = useContext(DocumentSourceContext);
  const allDocuments = useLinkableSummaries(source);
  const query = trigger.query.trim();

  if (isNaming) {
    const name = query || defaultDocumentName;
    const create: Choice = {
      id: "create",
      label: `Create “${name}”`,
      icon: <HugeiconsIcon icon={FilePlusIcon} />,
      choose: () => trigger.replace(insertLink(name, getDocumentUrl(createDocument(query)))),
    };
    return (
      <TriggerMenu
        trigger={trigger}
        groups={[{ label: "Name the new document", choices: [create] }]}
      />
    );
  }

  const linkable = allDocuments
    .filter(({ id }) => id !== editingId)
    .map((document) => ({ id: document.id, label: getDocumentName(document) }));
  const matches = search(linkable, query).map(({ id, label }) => ({
    id,
    label,
    icon: <HugeiconsIcon icon={FileTextIcon} />,
    choose: () => {
      trigger.replace(insertLink(label, getDocumentUrl(id)));
      source.addFromLibrary?.(id).catch(() => toasts.add({ title: "Couldn’t add the document" }));
    },
  }));

  const newDocument: Choice = {
    id: "new",
    label: "New document…",
    icon: <HugeiconsIcon icon={FilePlusIcon} />,
    isFallback: true,
    choose: () => setIsNaming(true),
  };
  const choices = source === librarySource ? [...matches, newDocument] : matches;

  return <TriggerMenu trigger={trigger} groups={[{ label: "Documents", choices }]} />;
}
