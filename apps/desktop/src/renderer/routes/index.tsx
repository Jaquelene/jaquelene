import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "#renderer/components/button.tsx";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const [greeting, setGreeting] = useState<string>();

  async function greet() {
    setGreeting(await window.jaquelene.greet());
  }

  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4">
      <h1 className="text-3xl font-semibold">{greeting ?? "Jaquelene"}</h1>
      <Button onClick={() => void greet()}>Say hello</Button>
    </main>
  );
}
