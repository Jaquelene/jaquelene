import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Field } from "@jaquelene/ui/field";
import { Redacted } from "effect";
import { type ReactElement, type SubmitEvent, useState } from "react";
import { useOpenRouterAction } from "#renderer/providers/openrouter.ts";

const keysUrl = "https://openrouter.ai/settings/keys";

export function OpenRouterKeyDialog({ trigger }: { trigger: ReactElement }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger render={trigger} />
      <Dialog.Content>
        <Dialog.Title>Connect OpenRouter</Dialog.Title>
        <KeyForm onConnect={() => setOpen(false)} />
      </Dialog.Content>
    </Dialog.Root>
  );
}

function KeyForm({ onConnect }: { onConnect: () => void }) {
  const [key, setKey] = useState("");
  const { pending, error, run } = useOpenRouterAction("Couldn’t connect. Try again.");
  const trimmedKey = key.trim();

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const connected = await run((backend) =>
      backend.ConnectOpenRouter({ key: Redacted.make(trimmedKey) }),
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
