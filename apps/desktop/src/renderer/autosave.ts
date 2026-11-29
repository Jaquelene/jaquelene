import { createStore, type ReadableStore, type Store } from "#renderer/store.ts";

export type SaveStatus = "saved" | "saving" | "failed";

export interface AutosavedStore<Value> extends Store<Value> {
  saveStatus: ReadableStore<SaveStatus>;
  save: () => Promise<void>;
}

export function createAutosavedStore<Value>(
  initialValue: Value,
  saveValue: (value: Value) => Promise<unknown>,
): AutosavedStore<Value> {
  const store = createStore(initialValue);
  const saveStatus = createStore<SaveStatus>("saved");

  async function save() {
    if (saveStatus.get() === "saving") return;
    saveStatus.set("saving");

    let value: Value;
    let result: SaveStatus;
    do {
      value = store.get();
      result = await saveValue(value).then(
        () => "saved",
        () => "failed",
      );
    } while (value !== store.get());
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
