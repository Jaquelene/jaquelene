import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { Switch } from "@jaquelene/ui/switch";
import type { OpenRouterConnection } from "#bridge/openrouter.ts";
import { useLiveValue } from "#renderer/backend/live-value.ts";
import { OpenRouterKeyDialog } from "#renderer/providers/openrouter-key-dialog.tsx";
import {
  openRouter,
  problemMessages,
  useOpenRouterAction,
} from "#renderer/providers/openrouter.ts";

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
  const { pending, error, run } = useOpenRouterAction("Couldn’t update OpenRouter. Try again.");

  return (
    <Item.Root>
      <Item.Content>
        <Item.Title>OpenRouter</Item.Title>
        <Item.Description>{error ?? describe(connection)}</Item.Description>
      </Item.Content>
      <Item.Control className="gap-2">
        {connection._tag === "Disconnected" && (
          <OpenRouterKeyDialog trigger={<Button>Connect</Button>} />
        )}
        {connection._tag === "Failed" && connection.problem === "CheckFailed" && (
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => run((backend) => backend.CheckOpenRouter())}
          >
            Try again
          </Button>
        )}
        {(connection._tag === "Connected" || connection._tag === "Failed") && (
          <>
            <OpenRouterKeyDialog trigger={<Button variant="secondary">Replace key</Button>} />
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => run((backend) => backend.DisconnectOpenRouter())}
            >
              Remove
            </Button>
          </>
        )}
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
            run((backend) => backend.SetZeroDataRetention({ enabled: checked }))
          }
        />
      </Item.Control>
    </Item.Root>
  );
}
