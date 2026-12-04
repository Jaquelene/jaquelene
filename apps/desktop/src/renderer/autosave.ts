import { createStore, type ReadableStore, type Store } from "#renderer/store.ts";

type SaveStatus = "saved" | "saving" | "failed";

export interface Autosave {
  saveStatus: ReadableStore<SaveStatus>;
  save: () => Promise<void>;
}

export interface AutosavedStore<Value> extends Store<Value>, Autosave {
  receive: (value: Value) => void;
}

export function createAutosavedStore<Value>(
  initialValue: Value,
  saveValue: (value: Value) => Promise<unknown>,
): AutosavedStore<Value> {
  const store = createStore(initialValue);
  const saveStatus = createStore<SaveStatus>("saved");
  let saving: Promise<void> | undefined;

  async function saveLatest() {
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

    saving = undefined;
    saveStatus.set(result);
  }

  function save() {
    saving ??= saveLatest();
    return saving;
  }

  return {
    ...store,
    set(value) {
      store.set(value);
      void save();
    },
    receive(value) {
      store.set(value);
      if (!saving && saveStatus.get() !== "saved") saveStatus.set("saved");
    },
    saveStatus,
    save,
  };
}
