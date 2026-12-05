import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowUpRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowUpRight01Icon";
import Plug01Icon from "@hugeicons-pro/core-stroke-rounded/Plug01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { Redacted } from "effect";
import { type RefObject, type SubmitEvent, useEffect, useRef, useState } from "react";
import { providerBrand } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { useOpenRouterAction } from "#renderer/providers/openrouter/openrouter.ts";

const keysUrl = "https://openrouter.ai/settings/keys";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  finalFocus: RefObject<HTMLElement | null>;
}

export function KeyDialog({ open, onOpenChange, finalFocus }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content finalFocus={finalFocus}>
        <Dialog.Title className="sr-only">Connect OpenRouter</Dialog.Title>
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
    <form onSubmit={submit}>
      <Dialog.Field invalid={error !== undefined}>
        <div className="flex items-center gap-3">
          <BrandLogo brand={providerBrand("openrouter")} />
          <Dialog.Input
            type="password"
            autoComplete="off"
            aria-label="OpenRouter API key"
            placeholder="Paste your OpenRouter API key"
            value={key}
            onValueChange={setKey}
          />
        </div>
        <Dialog.Error match={error !== undefined}>{error}</Dialog.Error>
      </Dialog.Field>
      <Dialog.Actions>
        <Dialog.Action type="submit" disabled={pending || trimmedKey === ""}>
          <HugeiconsIcon icon={Plug01Icon} />
          {pending ? "Checking key…" : "Connect"}
        </Dialog.Action>
        <Dialog.Action render={<a href={keysUrl} target="_blank" rel="noreferrer" />}>
          <HugeiconsIcon icon={ArrowUpRight01Icon} />
          Get an API key
        </Dialog.Action>
        <Dialog.Close render={<Dialog.Action />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Cancel
        </Dialog.Close>
      </Dialog.Actions>
    </form>
  );
}
