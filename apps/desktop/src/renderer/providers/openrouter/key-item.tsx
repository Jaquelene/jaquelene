import Key01Icon from "@hugeicons-pro/core-stroke-rounded/Key01Icon";
import Unlink01Icon from "@hugeicons-pro/core-stroke-rounded/Unlink01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { Menu } from "@jaquelene/ui/menu";
import { StatusPill } from "@jaquelene/ui/status-pill";
import { useEffect, useRef, useState } from "react";
import type { OpenRouterConnection } from "#bridge/openrouter.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { OptionsMenu } from "#renderer/options-menu.tsx";
import { KeyDialog } from "#renderer/providers/openrouter/key-dialog.tsx";
import { problemMessages } from "#renderer/providers/openrouter/openrouter.ts";

function describe(connection: OpenRouterConnection) {
  switch (connection._tag) {
    case "Checking":
      return "Checking…";
    case "Disconnected":
      return "Use your own OpenRouter account";
    case "Connected":
      return connection.keyLabel;
    case "Failed":
      return <span className="text-danger">{problemMessages[connection.problem]}</span>;
  }
}

function needsNewKey(connection: OpenRouterConnection) {
  return (
    connection._tag === "Failed" &&
    (connection.problem === "InvalidKey" || connection.problem === "ManagementKey")
  );
}

export function KeyItem({ connection }: { connection: OpenRouterConnection }) {
  const [keyDialogOpen, setKeyDialogOpen] = useState(false);
  const mainControl = useRef<HTMLButtonElement>(null);
  const awaitingResult = useRef(false);
  const openKeyDialog = () => setKeyDialogOpen(true);

  useEffect(() => {
    if (!awaitingResult.current || connection._tag === "Checking") return;
    awaitingResult.current = false;
    if (document.activeElement === document.body) mainControl.current?.focus();
  }, [connection]);

  function check() {
    awaitingResult.current = true;
    void callBackend((backend) => backend.CheckOpenRouter());
  }

  function disconnect() {
    awaitingResult.current = true;
    void callBackend((backend) => backend.DisconnectOpenRouter());
  }

  return (
    <Item.Root>
      <Item.Content>
        <div>API key</div>
        <Item.Description>{describe(connection)}</Item.Description>
      </Item.Content>
      <Item.Control>
        {connection._tag === "Disconnected" && (
          <Button ref={mainControl} onClick={openKeyDialog}>
            Connect
          </Button>
        )}
        {connection._tag === "Connected" && (
          <StatusPill className="text-success">Connected</StatusPill>
        )}
        {connection._tag === "Failed" &&
          (needsNewKey(connection) ? (
            <Button onClick={openKeyDialog}>Replace key</Button>
          ) : (
            <Button onClick={check}>Try again</Button>
          ))}
        {(connection._tag === "Connected" || connection._tag === "Failed") && (
          <OptionsMenu label="OpenRouter options" triggerRef={mainControl}>
            <Menu.Item onClick={openKeyDialog}>
              <HugeiconsIcon icon={Key01Icon} />
              Replace key
            </Menu.Item>
            <Menu.Item onClick={disconnect}>
              <HugeiconsIcon icon={Unlink01Icon} />
              Disconnect
            </Menu.Item>
          </OptionsMenu>
        )}
        <KeyDialog open={keyDialogOpen} onOpenChange={setKeyDialogOpen} finalFocus={mainControl} />
      </Item.Control>
    </Item.Root>
  );
}
