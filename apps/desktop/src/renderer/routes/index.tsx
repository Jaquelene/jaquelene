import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { createFileRoute } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";

export const Route = createFileRoute("/")({
  staticData: { title: "Home" },
  loader: () => callBackend((backend) => backend.Greet()),
  component: Home,
});

function Home() {
  const greeting = Route.useLoaderData();

  return (
    <div className="grid h-full place-items-center">
      <Dialog.Root>
        <Dialog.Trigger render={<Button />}>Say hello</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>{greeting}</Dialog.Title>
          <Dialog.Actions>
            <Dialog.Close render={<Dialog.Action />}>Close</Dialog.Close>
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}
