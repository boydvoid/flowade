// What was typed into files and not saved yet, kept in the window's own database so it is
// still there after quitting. Saving a file, or closing it without saving, removes it.
export type Draft = {
  key: string;
  text: string;
  /** The version on disk it was typed into, or null when the file wasn't there. */
  version: string | null;
};

let opening: Promise<IDBDatabase> | null = null;
const database = () =>
  (opening ??= new Promise((done, fail) => {
    const ask = indexedDB.open("flowade.drafts", 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore("drafts", { keyPath: "key" });
    ask.onsuccess = () => done(ask.result);
    ask.onerror = () => fail(ask.error);
  }));

async function run<T>(mode: IDBTransactionMode, work: (drafts: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const transaction = (await database()).transaction("drafts", mode);
  return new Promise((done, fail) => {
    const ask = work(transaction.objectStore("drafts"));
    transaction.oncomplete = () => done(ask.result);
    transaction.onerror = transaction.onabort = () => fail(transaction.error);
  });
}

export const keepDraft = (draft: Draft) => run("readwrite", (drafts) => drafts.put(draft));
export const dropDraft = (key: string) => run("readwrite", (drafts) => drafts.delete(key));
export const draftOf = (key: string) => run<Draft | undefined>("readonly", (drafts) => drafts.get(key));
export const draftKeys = () => run("readonly", (drafts) => drafts.getAllKeys()) as Promise<string[]>;
