import { toasts } from "@jaquelene/ui/toast";
import { Effect } from "effect";
import { useEffect, useRef, useState } from "react";
import type { ImageFailureReason, ImageReference, NamedAsset } from "#bridge/assets.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { callBackend } from "#renderer/backend/client.ts";

const nameWords = 6;

const failures: Record<ImageFailureReason, string> = {
  CannotMakeImages: "This model can’t make images. Choose another one.",
  MissingImage: "One of its reference images is gone.",
  UnsupportedAsset: "One of its reference images can’t be read.",
  Setup: "The model’s provider isn’t set up to make images.",
  UsageLimit: "The provider’s image limit or credits ran out.",
  RateLimited: "Too many images were requested. Try again in a moment.",
  Blocked: "The provider blocked this image.",
  Unavailable: "Image generation is unavailable right now.",
  Failed: "Something went wrong. Try again.",
};

interface Made {
  readonly _tag: "Made";
  readonly image: Uint8Array<ArrayBuffer>;
  readonly url: string;
  readonly keptId: string | null;
}

type DraftState =
  | { readonly _tag: "Making" }
  | Made
  | { readonly _tag: "Stopped" }
  | { readonly _tag: "Failed"; readonly message: string };

export interface ImageDraft {
  readonly id: string;
  readonly number: number;
  readonly prompt: string;
  readonly imageIds: readonly string[];
  readonly basis: number | null;
  readonly state: DraftState;
}

export type MadeDraft = ImageDraft & { readonly state: Made };

interface DraftOrder {
  readonly choice: ModelChoice;
  readonly prompt: string;
  readonly imageIds: readonly string[];
  readonly basis: MadeDraft | undefined;
}

export function isMade(draft: ImageDraft): draft is MadeDraft {
  return draft.state._tag === "Made";
}

function nameFrom(prompt: string) {
  const words = prompt.trim().split(/\s+/).slice(0, nameWords).join(" ");
  const name = words.replace(/[\s,.;:!?-]+$/, "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function useImageDrafts() {
  const [drafts, setDrafts] = useState<readonly ImageDraft[]>([]);
  const making = useRef<AbortController>(null);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const created = urls.current;
    return () => {
      making.current?.abort();
      for (const url of created) URL.revokeObjectURL(url);
    };
  }, []);

  function settle(id: string, state: DraftState) {
    setDrafts((current) => current.map((draft) => (draft.id === id ? { ...draft, state } : draft)));
  }

  function show(image: Uint8Array<ArrayBuffer>): DraftState {
    const url = URL.createObjectURL(new Blob([image]));
    urls.current.add(url);
    return { _tag: "Made", image, url, keptId: null };
  }

  async function generate({ choice, prompt, imageIds, basis }: DraftOrder) {
    const id = crypto.randomUUID();
    setDrafts((current) => [
      ...current,
      {
        id,
        number: current.length + 1,
        prompt,
        imageIds,
        basis: basis?.number ?? null,
        state: { _tag: "Making" },
      },
    ]);
    const controller = new AbortController();
    making.current = controller;
    const references: ImageReference[] = [
      ...imageIds.map((assetId) => ({ assetId })),
      ...(basis ? [{ image: basis.state.image }] : []),
    ];
    const state = await callBackend(
      (backend) =>
        backend.GenerateImage({ choice, prompt, references }).pipe(
          Effect.map((image) => show(new Uint8Array(image))),
          Effect.catchTag("ImageNotMade", ({ reason }) =>
            Effect.succeed<DraftState>({ _tag: "Failed", message: failures[reason] }),
          ),
        ),
      controller.signal,
    ).catch((): DraftState =>
      controller.signal.aborted
        ? { _tag: "Stopped" }
        : { _tag: "Failed", message: "Couldn’t make the image. Try again." },
    );
    if (making.current === controller) making.current = null;
    settle(id, state);
  }

  async function stop() {
    making.current?.abort();
  }

  async function keep({ id, prompt, state }: MadeDraft): Promise<NamedAsset | null> {
    const name = nameFrom(prompt);
    if (state.keptId) return { id: state.keptId, name };
    const keptId = await callBackend((backend) =>
      backend.AddAsset({ bytes: state.image, name }),
    ).catch(() => null);
    if (!keptId) {
      toasts.add({ title: "Couldn’t keep the image. Try again." });
      return null;
    }
    settle(id, { ...state, keptId });
    return { id: keptId, name };
  }

  return {
    drafts,
    isMaking: drafts.some(({ state }) => state._tag === "Making"),
    generate,
    stop,
    keep,
  };
}
