import { createAutosavedStore } from "#renderer/autosave.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createStore, type Store } from "#renderer/store.ts";

export interface Draft {
  text: Store<string>;
  imageIds: Store<readonly string[]>;
}

const drafts = new Map<string, Promise<Draft>>();

export function createDraft(): Draft {
  return { text: createStore(""), imageIds: createStore<readonly string[]>([]) };
}

export function loadDraft(chatId: string) {
  const known = drafts.get(chatId);
  if (known) return known;

  const draft = callBackend((backend) => backend.GetDraft({ chatId })).then(
    ({ text, imageIds }): Draft => ({
      text: createAutosavedStore(text, (latest) =>
        callBackend((backend) => backend.SaveDraftText({ chatId, text: latest })),
      ),
      imageIds: createAutosavedStore(imageIds, (latest) =>
        callBackend((backend) => backend.SaveDraftImages({ chatId, imageIds: latest })),
      ),
    }),
    createDraft,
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
