import type { ComponentType, ReactNode } from "react";
import type { FileKind } from "#bridge/file-kinds.ts";
import type { NamedFile } from "#bridge/files.ts";
import { imageAdder } from "#renderer/images/image-adder.tsx";

export interface FileAdderProps {
  folderId: string | null;
  selectedId: string | undefined;
  onAdded: (added: readonly NamedFile[]) => void;
  onLeave: () => void;
}

interface FileAdder {
  Menu: ComponentType<FileAdderProps>;
  hint: ReactNode;
  acceptsDrops: boolean;
}

export const fileAdders: Partial<Record<FileKind, FileAdder>> = { image: imageAdder };
