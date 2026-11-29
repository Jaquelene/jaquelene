import { Toast } from "@base-ui/react/toast";
import type { ReactNode } from "react";
import { Button } from "#ui/button/button.tsx";
import { IconButton } from "#ui/icon-button/icon-button.tsx";

export const toasts = Toast.createToastManager();

export function Toaster({ closeIcon }: { closeIcon: ReactNode }) {
  return (
    <Toast.Provider toastManager={toasts}>
      <Toast.Portal>
        <Toast.Viewport className="fixed right-4 bottom-4 grid w-96 max-w-[calc(100vw-2rem)] gap-2">
          <ToastList closeIcon={closeIcon} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList({ closeIcon }: { closeIcon: ReactNode }) {
  return Toast.useToastManager().toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className="rounded-lg border border-line bg-raised py-2 pr-2 pl-4 shadow-lg transition-[opacity,translate] duration-200 ease-out data-ending-style:translate-y-2 data-ending-style:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0"
    >
      <Toast.Content className="flex items-center gap-2">
        <Toast.Title className="min-w-0 flex-1 font-medium" />
        <Toast.Action render={<Button variant="secondary" />} />
        <Toast.Close render={<IconButton aria-label="Dismiss" />}>{closeIcon}</Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}
