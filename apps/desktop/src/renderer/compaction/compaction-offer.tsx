import { Button } from "@jaquelene/ui/button";
import { toasts } from "@jaquelene/ui/toast";
import { useEffect, useState } from "react";
import type { CompactionOutcome } from "#bridge/compaction.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { Composer } from "#renderer/chats/composer/index.ts";
import { formatTokens } from "#renderer/format-tokens.ts";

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

function describe(outcome: CompactionOutcome) {
  return outcome.status === "done"
    ? `Compacted context · ${formatTokens(outcome.before)} → ${formatTokens(outcome.after)} tokens`
    : "Couldn’t compact context";
}

interface Props {
  chatId: string;
  choice: ModelChoice | undefined;
  isReplying: boolean;
}

export function CompactionOffer({ chatId, choice, isReplying }: Props) {
  const tokens = useOfferedTokens(chatId, choice, isReplying);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isCompacting, setIsCompacting] = useState(false);
  const isOpen = tokens !== null && !isDismissed;

  async function compact() {
    if (!choice) return;
    setIsCompacting(true);
    try {
      const outcome = await callBackend((backend) => backend.CompactChat({ chatId, choice }));
      if (outcome) toasts.add({ title: describe(outcome) });
      setIsDismissed(true);
    } catch {
      toasts.add({ title: "Couldn’t compact context" });
    } finally {
      setIsCompacting(false);
    }
  }

  return (
    <Composer.Tray contentKey={isOpen ? "compaction" : null}>
      {tokens !== null && (
        <>
          <span className="min-w-0 truncate">Compact to save usage?</span>
          <span className="mr-auto shrink-0 text-muted">
            {formatTokens(tokens)} tokens in context
          </span>
          <Button variant="ghost" onClick={() => setIsDismissed(true)}>
            Not now
          </Button>
          <Button disabled={isCompacting} onClick={() => void compact()}>
            {isCompacting ? "Compacting…" : "Compact"}
          </Button>
        </>
      )}
    </Composer.Tray>
  );
}
