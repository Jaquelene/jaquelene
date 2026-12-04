import { toasts } from "@jaquelene/ui/toast";
import { useEffect } from "react";
import { watchBackend } from "#renderer/backend/client.ts";
import { announceDocumentChange, refreshShownDocuments } from "#renderer/documents/documents.ts";

const failureToast = "applied-changes-failure";

export function useAppliedChanges() {
  useEffect(() => {
    let stop: () => void;
    function start() {
      stop = watchBackend(
        (backend) => backend.WatchAppliedChanges(),
        announceDocumentChange,
        () =>
          toasts.add({
            id: failureToast,
            title: "The assistant’s edits stopped showing",
            timeout: 0,
            actionProps: {
              children: "Try again",
              onClick: () => {
                toasts.close(failureToast);
                start();
                refreshShownDocuments().catch(() =>
                  toasts.add({ title: "Couldn’t reload the open documents" }),
                );
              },
            },
          }),
      );
    }
    start();
    return () => {
      stop();
      toasts.close(failureToast);
    };
  }, []);
}
