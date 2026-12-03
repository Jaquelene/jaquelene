import { createAutosavedStore } from "#renderer/autosave.ts";
import { callBackend } from "#renderer/backend/client.ts";
import type { Store } from "#renderer/store.ts";

const drafts = new Map<string, Promise<Store<string>>>();

export function loadDraft(chatId: string) {
  const known = drafts.get(chatId);
  if (known) return known;

  const draft = callBackend((backend) => backend.GetDraft({ chatId })).then((text) =>
    createAutosavedStore(text, (latest) =>
      callBackend((backend) => backend.SaveDraft({ chatId, text: latest })),
    ),
  );
  drafts.set(chatId, draft);
  draft.catch(() => drafts.delete(chatId));
  return draft;
}

export function forgetDrafts(chatIds: readonly string[]) {
  for (const chatId of chatIds) drafts.delete(chatId);
}

export function returnToDraft(draft: Store<string>, text: string) {
  const typed = draft.get();
  draft.set(typed === "" ? text : `${text}\n\n${typed}`);
}
