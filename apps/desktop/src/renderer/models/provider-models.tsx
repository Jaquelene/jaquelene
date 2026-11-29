import { Button } from "@jaquelene/ui/button";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { Model, Provider } from "#bridge/providers.ts";
import { ProviderLogo } from "#renderer/providers/provider-logo.tsx";

interface Props {
  provider: Provider;
  children: (models: readonly Model[]) => ReactNode;
}

export function ProviderModels({ provider, children }: Props) {
  const { id, name, models } = provider;

  switch (models._tag) {
    case "Ready":
      return children(models.models);
    case "Loading":
      return <p className="w-fit px-2 py-1.5 shimmer-text">Loading models…</p>;
    case "Disconnected":
    case "Failed":
      return (
        <div className="grid h-full place-content-center justify-items-center gap-3 text-center text-muted">
          <ProviderLogo id={id} />
          <p>
            {models._tag === "Disconnected"
              ? `Connect ${name} to use its models`
              : `Couldn’t load models from ${name}`}
          </p>
          <Button nativeButton={false} render={<Link to="/settings/providers" />}>
            Open settings
          </Button>
        </div>
      );
  }
}
