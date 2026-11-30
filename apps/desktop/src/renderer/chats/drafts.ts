import { createAutosavedStore } from "#renderer/autosave.ts";
import { callBackend } from "#renderer/backend/client.ts";
import type { Store } from "#renderer/store.ts";

const drafts = new Map<string | null, Store<string>>();

export async function loadDraft(chatId: string | null, signal: AbortSignal) {
  const known = drafts.get(chatId);
  if (known) return known;

  const text = await callBackend((backend) => backend.GetDraft({ chatId }), signal);
  const draft =
    drafts.get(chatId) ??
    createAutosavedStore(text, (latest) =>
      callBackend((backend) => backend.SaveDraft({ chatId, text: latest })),
    );
  drafts.set(chatId, draft);
  return draft;
}

export function forgetDrafts(chatIds: readonly string[]) {
  for (const chatId of chatIds) drafts.delete(chatId);
}

export function returnToDraft(draft: Store<string>, text: string) {
  const typed = draft.get();
  draft.set(typed === "" ? text : `${text}\n\n${typed}`);
}
