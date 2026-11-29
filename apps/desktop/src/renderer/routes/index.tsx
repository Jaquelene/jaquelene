import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  loader: () => window.jaquelene.greet(),
  component: Home,
});

function Home() {
  const greeting = Route.useLoaderData();

  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4">
      <h1 className="text-3xl font-semibold">Jaquelene</h1>
      <Dialog.Root>
        <Dialog.Trigger render={<Button />}>Say hello</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>{greeting}</Dialog.Title>
          <Dialog.Close render={<Button />}>Close</Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>
    </main>
  );
}
