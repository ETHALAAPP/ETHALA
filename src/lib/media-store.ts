/* ---------------------------------------------------------------------------
   THE MEDIA STORE (Messenger 2.0) — the photos and files of conversations,
   kept in this browser's IndexedDB under their attachment id.

   localStorage holds a few megabytes for the whole app, so a conversation
   stores only a light thumbnail of each photo (`ConversationAttachment.thumb`);
   the reduced photo and every file live here and are read when someone opens
   them. Nothing leaves the device. A backend replaces this module with an
   upload (`POST /conversations/:id/attachments`) and a signed download.

   Writes come first: a message is saved only once its media is stored, so a
   message never points at something that was never kept. A media missing on
   read (another device, cleared site data) is said as such by the screen.
   ------------------------------------------------------------------------ */

const DB_NAME = "ethala.media";
const STORE = "media";

let opening: Promise<IDBDatabase> | null = null;

function database(): Promise<IDBDatabase> {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("open"));
  });
  opening.catch(() => {
    opening = null;
  });
  return opening;
}

function run<T>(mode: IDBTransactionMode, body: (store: IDBObjectStore) => IDBRequest<T> | null): Promise<T | undefined> {
  return database().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = body(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(request ? request.result : undefined);
        tx.onerror = () => reject(tx.error ?? new Error("tx"));
        tx.onabort = () => reject(tx.error ?? new Error("abort"));
      }),
  );
}

/** Keep every blob, or none: one transaction. */
export async function putMedia(entries: Array<{ id: string; blob: Blob }>): Promise<boolean> {
  if (entries.length === 0) return true;
  try {
    await database().then(
      (db) =>
        new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE, "readwrite");
          const store = tx.objectStore(STORE);
          for (const entry of entries) store.put(entry.blob, entry.id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error("tx"));
          tx.onabort = () => reject(tx.error ?? new Error("abort"));
        }),
    );
    return true;
  } catch {
    return false;
  }
}

export async function getMedia(id: string): Promise<Blob | null> {
  try {
    const value = await run<unknown>("readonly", (store) => store.get(id));
    return value instanceof Blob ? value : null;
  } catch {
    return null;
  }
}

/* A photograph opened again is there at once: the last few keep their address
   for as long as the app is open, and give it back when others take their
   place or when they are erased. */
const MOST_OPEN = 6;
const open = new Map<string, string>();

function close(id: string) {
  const url = open.get(id);
  if (url) URL.revokeObjectURL(url);
  open.delete(id);
}

/** The address of a photograph already opened, if it still has one. */
export const openedMedia = (id: string): string | null => open.get(id) ?? null;

/** An address to draw a stored photograph from; null when it is not here. */
export async function openMedia(id: string): Promise<string | null> {
  const blob = open.has(id) ? null : await getMedia(id);
  const url = open.get(id) ?? (blob && URL.createObjectURL(blob));
  if (!url) return null;
  open.delete(id);
  open.set(id, url);
  if (open.size > MOST_OPEN) close(open.keys().next().value!);
  return url;
}

export async function deleteMedia(ids: string[]): Promise<void> {
  ids.forEach(close);
  if (ids.length === 0) return;
  try {
    await database().then(
      (db) =>
        new Promise<void>((resolve) => {
          const tx = db.transaction(STORE, "readwrite");
          for (const id of ids) tx.objectStore(STORE).delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        }),
    );
  } catch {
    /* Nothing kept, nothing to delete. */
  }
}

/** The reset erases the conversations; their media goes with them. */
export async function clearMedia(): Promise<void> {
  [...open.keys()].forEach(close);
  try {
    await run("readwrite", (store) => store.clear());
  } catch {
    /* Nothing kept. */
  }
}
