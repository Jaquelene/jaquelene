import {
  type DragEvent,
  type ClipboardEvent as PasteEvent,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { type NamedFile } from "#bridge/files.ts";
import { addImageFiles } from "#renderer/images/images.ts";

function hasFiles(event: DragEvent) {
  return event.dataTransfer.types.includes("Files");
}

interface Options {
  pastesAnywhere?: boolean;
  folderId?: string | null;
}

export function useImageDrop(
  onAdd: (added: readonly NamedFile[]) => void,
  { pastesAnywhere = false, folderId = null }: Options = {},
) {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepth = useRef(0);

  function add(files: readonly File[]) {
    void addImageFiles(files, folderId).then(onAdd);
  }

  function pasteImages(event: ClipboardEvent | PasteEvent) {
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length === 0) return;
    event.preventDefault();
    add(files);
  }

  const pasteAnywhere = useEffectEvent(pasteImages);

  useEffect(() => {
    if (!pastesAnywhere) return;
    window.addEventListener("paste", pasteAnywhere);
    return () => window.removeEventListener("paste", pasteAnywhere);
  }, [pastesAnywhere]);

  const dropProps = {
    ...(!pastesAnywhere && { onPaste: pasteImages }),
    onDragEnter(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current += 1;
      setIsDragging(true);
    },
    onDragOver(event: DragEvent) {
      if (hasFiles(event)) event.preventDefault();
    },
    onDragLeave(event: DragEvent) {
      if (!hasFiles(event)) return;
      dragDepth.current -= 1;
      if (dragDepth.current === 0) setIsDragging(false);
    },
    onDrop(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current = 0;
      setIsDragging(false);
      add(Array.from(event.dataTransfer.files));
    },
  };

  const overlay = isDragging && (
    <div className="pointer-events-none absolute inset-0 grid place-content-center rounded-[inherit] bg-overlay/90 text-base text-foreground ring-2 ring-accent ring-inset">
      Drop to add
    </div>
  );

  return { dropProps, overlay };
}
