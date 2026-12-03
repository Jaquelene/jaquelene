import { type DragEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import type { NamedAsset } from "#bridge/assets.ts";
import { addImageFiles } from "#renderer/assets/assets.ts";

function hasFiles(event: DragEvent) {
  return event.dataTransfer.types.includes("Files");
}

export function useImageDrop(onAdd: (added: readonly NamedAsset[]) => void) {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepth = useRef(0);

  function add(files: readonly File[]) {
    void addImageFiles(files).then(onAdd);
  }

  const pasteImages = useEffectEvent((event: ClipboardEvent) => {
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length === 0) return;
    event.preventDefault();
    add(files);
  });

  useEffect(() => {
    window.addEventListener("paste", pasteImages);
    return () => window.removeEventListener("paste", pasteImages);
  }, []);

  const dropProps = {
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
    <div className="pointer-events-none absolute inset-0 grid place-content-center bg-overlay/90 text-base text-foreground ring-2 ring-accent ring-inset">
      Drop to add
    </div>
  );

  return { dropProps, overlay };
}
