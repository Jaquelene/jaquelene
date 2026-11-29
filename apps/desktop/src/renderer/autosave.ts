import { createStore, type ReadableStore, type Store } from "#renderer/store.ts";

type SaveStatus = "saved" | "saving" | "failed";

export interface Autosave {
  saveStatus: ReadableStore<SaveStatus>;
  save: () => Promise<void>;
}

export interface AutosavedStore<Value> extends Store<Value>, Autosave {}

export function createAutosavedStore<Value>(
  initialValue: Value,
  saveValue: (value: Value) => Promise<unknown>,
): AutosavedStore<Value> {
  const store = createStore(initialValue);
  const saveStatus = createStore<SaveStatus>("saved");
  let isSaving = false;

  async function save() {
    if (isSaving) return;
    isSaving = true;
    if (saveStatus.get() === "saved") saveStatus.set("saving");

    let value: Value;
    let result: SaveStatus;
    do {
      value = store.get();
      result = await saveValue(value).then(
        () => "saved",
        () => "failed",
      );
    } while (value !== store.get());

    isSaving = false;
    saveStatus.set(result);
  }

  return {
    ...store,
    set(value) {
      store.set(value);
      void save();
    },
    saveStatus,
    save,
  };
}
