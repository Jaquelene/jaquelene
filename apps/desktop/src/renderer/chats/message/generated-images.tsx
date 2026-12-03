import type { Asset } from "#bridge/assets.ts";
import type { ReplyStep, ToolStep } from "#bridge/steps.ts";
import { assets } from "#renderer/assets/assets.ts";
import { Picture } from "#renderer/assets/picture.tsx";
import { useStore } from "#renderer/store.ts";

type ImageStep = Extract<ToolStep, { _tag: "GenerateImage" }>;

function isImageStep(step: ReplyStep): step is ImageStep {
  return step._tag === "GenerateImage";
}

interface ShownImage {
  step: ImageStep;
  image: Asset | null;
}

interface Props {
  steps: readonly ReplyStep[];
  isStreaming: boolean;
}

export function GeneratedImages({ steps, isStreaming }: Props) {
  const images = useStore(assets);
  const shown = steps.filter(isImageStep).flatMap((step): ShownImage[] => {
    if (step.status === "running") return isStreaming ? [{ step, image: null }] : [];
    const image = images?.find(({ id }) => id === step.assetId);
    return image ? [{ step, image }] : [];
  });
  if (shown.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {shown.map(({ step, image }) => (
        <GeneratedImage key={step.callId} step={step} image={image} />
      ))}
    </div>
  );
}

function GeneratedImage({ step, image }: ShownImage) {
  return (
    <div className="w-fit max-w-full overflow-hidden rounded-md">
      {image ? (
        <Picture image={image} label={step.name} />
      ) : (
        <div
          role="img"
          aria-label={`Making “${step.name}”`}
          className="size-80 animate-pulse bg-fill"
        />
      )}
    </div>
  );
}
