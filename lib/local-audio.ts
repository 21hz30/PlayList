export type AudioScene = "run" | "strength";

export type LocalAudioTrack = {
  id: string;
  scene: AudioScene;
  title: string;
  filename: string;
  mimeType: string;
  size: number;
  createdAt: number;
  blob: Blob;
};

export type StoredAudioTrack = LocalAudioTrack & { persistent: boolean };

const DATABASE = "zimo-local-audio-v1";
const STORE = "tracks";
export const MAX_AUDIO_BYTES = 50 * 1024 * 1024;

// If browser storage is unavailable, preserve changes while this page is open.
// Audio bytes never enter localStorage or leave the device.
const sessionTracks = new Map<string, LocalAudioTrack>();
const sessionDeleted = new Set<string>();

export function validateAudioFile(file: File): string | null {
  if (!file.size) return "This file is empty. Choose an audio file.";
  if (file.size > MAX_AUDIO_BYTES) return "Choose a file smaller than 50 MB.";
  if (!file.type.startsWith("audio/") && !/\.(mp3|wav|m4a|ogg|aac|flac|webm)$/i.test(file.name)) {
    return "Choose an audio file, such as MP3, WAV, M4A, or OGG.";
  }
  return null;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("Local audio storage is unavailable.")); return; }
    let settled = false;
    const timeout = setTimeout(() => {
      settled = true;
      reject(new Error("Local audio storage did not respond."));
    }, 4000);
    const fail = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(new Error("Local audio storage is unavailable."));
    };
    let request: IDBOpenDBRequest;
    try { request = indexedDB.open(DATABASE, 1); }
    catch { fail(); return; }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onerror = fail;
    request.onblocked = fail;
    request.onsuccess = () => {
      if (settled) { request.result.close(); return; }
      settled = true;
      clearTimeout(timeout);
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
  });
}

async function operation<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      let result: T;
      request.onsuccess = () => { result = request.result; };
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(new Error("Could not save audio on this device."));
      transaction.onabort = () => reject(new Error("Audio storage was interrupted."));
    });
  } finally { database.close(); }
}

function validTrack(value: unknown): value is LocalAudioTrack {
  if (!value || typeof value !== "object") return false;
  const track = value as Partial<LocalAudioTrack>;
  return typeof track.id === "string" && typeof track.title === "string"
    && typeof track.filename === "string" && (track.scene === "run" || track.scene === "strength")
    && track.blob instanceof Blob && track.blob.size <= MAX_AUDIO_BYTES;
}

export async function loadLocalAudio(): Promise<{ tracks: StoredAudioTrack[]; storageAvailable: boolean }> {
  let persisted: LocalAudioTrack[] = [];
  let storageAvailable = true;
  try { persisted = (await operation<unknown[]>("readonly", store => store.getAll())).filter(validTrack); }
  catch { storageAvailable = false; }
  const combined = new Map<string, StoredAudioTrack>();
  for (const track of persisted) if (!sessionDeleted.has(track.id)) combined.set(track.id, { ...track, persistent: true });
  for (const track of sessionTracks.values()) combined.set(track.id, { ...track, persistent: false });
  return { tracks: [...combined.values()].sort((a, b) => a.createdAt - b.createdAt), storageAvailable };
}

export async function saveLocalAudio(track: LocalAudioTrack): Promise<boolean> {
  sessionDeleted.delete(track.id);
  try {
    await operation("readwrite", store => store.put(track));
    sessionTracks.delete(track.id);
    return true;
  } catch {
    sessionTracks.set(track.id, track);
    return false;
  }
}

export async function removeLocalAudio(id: string): Promise<boolean> {
  sessionTracks.delete(id);
  try {
    await operation("readwrite", store => store.delete(id));
    sessionDeleted.delete(id);
    return true;
  } catch {
    sessionDeleted.add(id);
    return false;
  }
}
