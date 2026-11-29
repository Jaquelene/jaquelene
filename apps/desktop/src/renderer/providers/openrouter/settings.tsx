import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { Switch } from "@jaquelene/ui/switch";
import { useState } from "react";
import type { OpenRouterConnection } from "#bridge/openrouter.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { useLiveValue } from "#renderer/backend/live-value.ts";
import { KeyDialog } from "#renderer/providers/openrouter/key-dialog.tsx";
import {
  openRouter,
  problemMessages,
  useOpenRouterAction,
} from "#renderer/providers/openrouter/openrouter.ts";

export function OpenRouterSettings() {
  const state = useLiveValue(openRouter);
  if (!state) return null;

  return (
    <Item.Group>
      <ConnectionItem connection={state.connection} />
      <ZeroDataRetentionItem enabled={state.zeroDataRetention} />
    </Item.Group>
  );
}

function describe(connection: OpenRouterConnection) {
  switch (connection._tag) {
    case "Checking":
      return "Checking…";
    case "Disconnected":
      return "Use your own API key to chat with models from many providers";
    case "Connected":
      return `Connected with ${connection.keyLabel}`;
    case "Failed":
      return problemMessages[connection.problem];
  }
}

function ConnectionItem({ connection }: { connection: OpenRouterConnection }) {
  const [keyDialogOpen, setKeyDialogOpen] = useState(false);
  const hasKey = connection._tag === "Connected" || connection._tag === "Failed";

  return (
    <Item.Root>
      <Item.Content>
        <div>OpenRouter</div>
        <Item.Description>{describe(connection)}</Item.Description>
      </Item.Content>
      <Item.Control className="gap-2">
        {connection._tag === "Failed" && (
          <Button
            variant="secondary"
            onClick={() => callBackend((backend) => backend.CheckOpenRouter())}
          >
            Try again
          </Button>
        )}
        {connection._tag !== "Checking" && (
          <Button variant={hasKey ? "secondary" : "primary"} onClick={() => setKeyDialogOpen(true)}>
            {hasKey ? "Replace key" : "Connect"}
          </Button>
        )}
        {hasKey && (
          <Button
            variant="secondary"
            onClick={() => callBackend((backend) => backend.DisconnectOpenRouter())}
          >
            Remove
          </Button>
        )}
        <KeyDialog open={keyDialogOpen} onOpenChange={setKeyDialogOpen} />
      </Item.Control>
    </Item.Root>
  );
}

function ZeroDataRetentionItem({ enabled }: { enabled: boolean }) {
  const { pending, error, run } = useOpenRouterAction("Couldn’t save this setting. Try again.");

  return (
    <Item.Root>
      <Item.Content>
        <Item.Label>Zero data retention</Item.Label>
        <Item.Description>
          {error ??
            "Only use models whose providers don’t store your chats. Fewer models are available, and your OpenRouter account settings can still let some keep chats for safety checks."}
        </Item.Description>
      </Item.Content>
      <Item.Control>
        <Switch
          checked={enabled}
          disabled={pending}
          onCheckedChange={(checked) =>
            run((backend) => backend.SetOpenRouterZeroDataRetention({ enabled: checked }))
          }
        />
      </Item.Control>
    </Item.Root>
  );
}
