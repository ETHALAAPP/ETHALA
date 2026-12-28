import { inlineBlob, putMedia } from "@/utils/media";
import { photoKey, type ApplicationSnapshot } from "@/data/admission";
import { newAttachmentId } from "@/data/conversations";
import type { DemoState } from "./reducer";
import type { DemoStore } from "./store";

export type StoredMedia = {
  type: "mediaStored";
  photos: Map<string, string>;
  health: Map<string, string>;
};

// Apply substitutions to the latest state only. A concurrent photo edit,
// deleted document, sign-out or reset must never be undone by a late write.
export function linkMedia(state: DemoState, { photos, health }: StoredMedia): DemoState {
  let { account, sitter } = state;
  const portrait = account?.photoUrl && photos.get(account.photoUrl);
  if (account && portrait) account = { ...account, photoUrl: portrait };
  const ref = sitter?.profile.photoUrl && photos.get(sitter.profile.photoUrl);
  if (sitter && ref) {
    const key = photoKey(sitter.profile.photoUrl);
    const move = (s: ApplicationSnapshot) => (s.photoKey === key && !s.photoRef ? { ...s, photoRef: ref, photoKey: photoKey(ref) } : s);
    const app = sitter.application;
    sitter = {
      ...sitter,
      profile: { ...sitter.profile, photoUrl: ref },
      application: {
        ...app,
        snapshots: app.snapshots.map(move),
        activationBaseline: app.activationBaseline && move(app.activationBaseline),
      },
    };
  }
  let changed = false;
  const pets = state.pets.map((pet) => {
    const photo = pet.photoUrl && photos.get(pet.photoUrl);
    if (!photo && !pet.health.documents.some((d) => health.has(d.dataUrl))) return pet;
    changed = true;
    return {
      ...pet,
      photoUrl: photo || pet.photoUrl,
      health: { ...pet.health, documents: pet.health.documents.map((d) => ({ ...d, dataUrl: health.get(d.dataUrl) ?? d.dataUrl })) },
    };
  });
  if (!changed && account === state.account && sitter === state.sitter) return state;
  return { ...state, account, sitter, pets };
}

// Copy the already encoded bytes once. Retry safely on a later startup if
// either store was unavailable. Portraits and medical records never share keys.
export async function migrateInlineMedia(store: DemoStore) {
  const state = store.getState();
  const photos = new Map<string, string>();
  const health = new Map<string, string>();
  for (const value of [state.account?.photoUrl, state.sitter?.profile.photoUrl, ...state.pets.map((p) => p.photoUrl)]) {
    if (value?.startsWith("data:image/")) photos.set(value, "");
  }
  for (const pet of state.pets)
    for (const doc of pet.health.documents) {
      if (doc.dataUrl.startsWith("data:")) health.set(doc.dataUrl, "");
    }
  if (!photos.size && !health.size) return;
  const entries: { id: string; blob: Blob }[] = [];
  for (const map of [photos, health])
    for (const data of map.keys()) {
      try {
        const blob = inlineBlob(data);
        if (!blob.size) throw Error("empty");
        const digest = globalThis.crypto?.subtle && (await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()));
        const key = digest ? Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("") : newAttachmentId();
        const id = (map === photos ? "media:photo-" : "media:health-") + key;
        entries.push({ id, blob });
        map.set(data, id);
      } catch {
        map.delete(data);
      }
    }
  if (entries.length && state === store.getState() && (await putMedia(entries))) {
    store.commit((current) => (current.account?.createdAt === state.account?.createdAt ? { type: "mediaStored", photos, health } : null));
  }
}
