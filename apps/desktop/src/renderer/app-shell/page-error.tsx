import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { LoadError } from "#renderer/app-shell/load-error.tsx";

export function PageError({ error }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <LoadError
      label="Couldn’t open this page"
      error={error}
      onRetry={() => void router.invalidate()}
    />
  );
}
