import { Button } from "@jaquelene/ui/button";
import { StoreFailure } from "#renderer/store.ts";

interface Props {
  label: string;
  error: unknown;
  onRetry: () => void;
}

export function LoadError({ label, error, onRetry }: Props) {
  return (
    <div
      role="alert"
      className="grid h-full place-content-center justify-items-center gap-4 text-muted"
    >
      <p>{label}</p>
      <Button
        onClick={() => {
          if (error instanceof StoreFailure) error.retry();
          onRetry();
        }}
      >
        Try again
      </Button>
    </div>
  );
}
