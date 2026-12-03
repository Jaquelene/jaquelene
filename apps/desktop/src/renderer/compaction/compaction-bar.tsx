import { Button } from "@jaquelene/ui/button";
import { toasts } from "@jaquelene/ui/toast";
import { useEffect, useState } from "react";
import type { CompactionActivity, CompactionOutcome } from "#bridge/compaction.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { Composer } from "#renderer/chats/composer/index.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { useStore } from "#renderer/store.ts";

function useOfferedTokens(chatId: string, choice: ModelChoice | undefined, isReplying: boolean) {
  const [tokens, setTokens] = useState<number | null>(null);
  const provider = choice?.provider;
  const model = choice?.model;
  const effort = choice?.effort ?? null;

  useEffect(() => {
    if (!provider || !model || isReplying) return;
    let isCurrent = true;
    const check = () =>
      void callBackend((backend) =>
        backend.GetCompactionOffer({ chatId, choice: { provider, model, effort } }),
      ).then(
        (offered) => isCurrent && setTokens(offered),
        () => {},
      );
    check();
    window.addEventListener("focus", check);
    return () => {
      isCurrent = false;
      window.removeEventListener("focus", check);
    };
  }, [chatId, provider, model, effort, isReplying]);

  return provider && model && !isReplying ? tokens : null;
}

const finishedShownMs = 5_000;

function useShownActivity(chatId: string) {
  const [live] = useState(() =>
    createLiveValue((backend) => backend.WatchCompactionActivity({ chatId })),
  );
  const activity = useStore(live);
  const [expired, setExpired] = useState<CompactionActivity>();

  useEffect(() => {
    if (activity?._tag !== "Finished") return;
    const timer = setTimeout(() => setExpired(activity), finishedShownMs);
    return () => clearTimeout(timer);
  }, [activity]);

  return activity === expired ? undefined : activity;
}

function Finished({ outcome }: { outcome: CompactionOutcome }) {
  if (outcome.status === "failed") {
    return <span className="text-danger">Couldn’t compact context</span>;
  }
  return (
    <>
      <span>Compacted context</span>
      <span className="text-muted tabular-nums">
        {formatTokens(outcome.before)} → {formatTokens(outcome.after)} tokens
      </span>
    </>
  );
}

interface Props {
  chatId: string;
  choice: ModelChoice | undefined;
  isReplying: boolean;
}

export function CompactionBar({ chatId, choice, isReplying }: Props) {
  const activity = useShownActivity(chatId);
  const isRunning = activity?._tag === "Running";
  const tokens = useOfferedTokens(chatId, choice, isReplying || isRunning);
  const [isDismissed, setIsDismissed] = useState(false);
  const offered = isDismissed ? null : tokens;
  const progress = isRunning || activity?._tag === "Finished" ? activity : null;

  function compact() {
    if (!choice) return;
    setIsDismissed(true);
    callBackend((backend) => backend.CompactChat({ chatId, choice })).catch(() =>
      toasts.add({ title: "Couldn’t compact context" }),
    );
  }

  return (
    <Composer.Tray contentKey={progress?._tag ?? (offered === null ? null : "Offer")}>
      {progress?._tag === "Running" && <span className="shimmer-text">Compacting context…</span>}
      {progress?._tag === "Finished" && <Finished outcome={progress.outcome} />}
      {!progress && offered !== null && (
        <>
          <span className="min-w-0 truncate">Compact to save usage?</span>
          <span className="mr-auto shrink-0 text-muted tabular-nums">
            {formatTokens(offered)} tokens in context
          </span>
          <Button variant="ghost" onClick={() => setIsDismissed(true)}>
            Not now
          </Button>
          <Button onClick={compact}>Compact</Button>
        </>
      )}
    </Composer.Tray>
  );
}
