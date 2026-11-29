import { Button } from "@jaquelene/ui/button";
import { Link } from "@tanstack/react-router";
import type { ModelsState, Provider } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";

interface Props {
  provider: Provider;
  status: Exclude<ModelsState["_tag"], "Ready">;
}

export function ProviderStatus({ provider, status }: Props) {
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-3 text-center text-muted">
      <BrandLogo brand={provider} />
      {status === "Loading" ? (
        <p className="shimmer-text">Loading models…</p>
      ) : (
        <>
          <p>
            {status === "Disconnected"
              ? `Connect ${provider.name} to use its models`
              : `Couldn’t load models from ${provider.name}`}
          </p>
          <Button nativeButton={false} render={<Link to="/settings/providers" />}>
            Open settings
          </Button>
        </>
      )}
    </div>
  );
}
