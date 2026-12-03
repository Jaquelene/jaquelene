import { Button } from "@jaquelene/ui/button";
import type { ModelsState, Provider } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { openSettings } from "#renderer/settings/settings-dialog-state.ts";

interface Props {
  provider: Provider;
  models: Exclude<ModelsState, { _tag: "Loading" | "Ready" }>;
}

export function ProviderStatus({ provider, models }: Props) {
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-4 text-center text-muted">
      <BrandLogo brand={provider} />
      <p>
        {models._tag === "ActionNeeded"
          ? models.message
          : `Couldn’t load models from ${provider.name}`}
      </p>
      <Button onClick={() => void openSettings("providers")}>Open settings</Button>
    </div>
  );
}
