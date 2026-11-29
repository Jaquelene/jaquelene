import { Button } from "@jaquelene/ui/button";
import { useRouter } from "@tanstack/react-router";

export function PageError() {
  const router = useRouter();

  return (
    <div
      role="alert"
      className="grid h-full place-content-center justify-items-center gap-3 text-muted"
    >
      <p>Couldn’t open this page</p>
      <Button onClick={() => router.invalidate()}>Try again</Button>
    </div>
  );
}
