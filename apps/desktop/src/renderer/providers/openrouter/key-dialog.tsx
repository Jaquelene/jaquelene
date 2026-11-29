import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Field } from "@jaquelene/ui/field";
import { Redacted } from "effect";
import { type SubmitEvent, useEffect, useRef, useState } from "react";
import { useOpenRouterAction } from "#renderer/providers/openrouter/openrouter.ts";

const keysUrl = "https://openrouter.ai/settings/keys";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeyDialog({ open, onOpenChange }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content>
        <Dialog.Title>Connect OpenRouter</Dialog.Title>
        <KeyForm open={open} onConnect={() => onOpenChange(false)} />
      </Dialog.Content>
    </Dialog.Root>
  );
}

function KeyForm({ open, onConnect }: { open: boolean; onConnect: () => void }) {
  const [key, setKey] = useState("");
  const { pending, error, run } = useOpenRouterAction("Couldn’t connect. Try again.");
  const request = useRef<AbortController>(null);
  const trimmedKey = key.trim();

  useEffect(() => {
    if (open) return () => request.current?.abort();
  }, [open]);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    request.current = new AbortController();
    const connected = await run(
      (backend) => backend.ConnectOpenRouter({ key: Redacted.make(trimmedKey) }),
      request.current.signal,
    );
    if (connected) onConnect();
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <Field.Root invalid={error !== undefined}>
        <Field.Label>API key</Field.Label>
        <Field.Input
          type="password"
          autoComplete="off"
          placeholder="sk-or-v1-…"
          value={key}
          onValueChange={setKey}
        />
        <Field.Error match={error !== undefined}>{error}</Field.Error>
      </Field.Root>
      <div className="flex items-center justify-between">
        <a
          className="text-xs text-muted underline hover:text-foreground"
          href={keysUrl}
          target="_blank"
          rel="noreferrer"
        >
          Get a key
        </a>
        <div className="flex gap-2">
          <Dialog.Close render={<Button variant="secondary" />}>Cancel</Dialog.Close>
          <Button type="submit" disabled={pending || trimmedKey === ""}>
            {pending ? "Checking…" : "Connect"}
          </Button>
        </div>
      </div>
    </form>
  );
}
