"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Dumbbell, FileAudio, Footprints, Pause, Play, Trash2, Upload } from "lucide-react";
import { loadLocalAudio, removeLocalAudio, saveLocalAudio, validateAudioFile, type AudioScene, type StoredAudioTrack } from "@/lib/local-audio";
import "@/app/music-upload.css";

type PlayableTrack = StoredAudioTrack & { objectUrl: string };
const categories: { id: AudioScene; title: string; description: string; icon: typeof Footprints }[] = [
  { id: "run", title: "Run", description: "The tracks that help you find your stride.", icon: Footprints },
  { id: "strength", title: "Strength", description: "The tracks that bring drive to your next set.", icon: Dumbbell },
];
const sessionNotice = "Some changes are kept only while this page is open. Keep your original music files.";

function sizeLabel(bytes: number) { return `${(bytes / 1024 / 1024).toFixed(1)} MB`; }
function storedTrack(track: PlayableTrack) {
  const { objectUrl: _objectUrl, persistent: _persistent, ...record } = track;
  return record;
}

export default function MusicUploadPanel({ onAuditionStart }: { onAuditionStart?: () => void }) {
  const panelId = useId();
  const [tracks, setTracks] = useState<PlayableTrack[]>([]);
  const [ready, setReady] = useState(false);
  const [uploading, setUploading] = useState<AudioScene | null>(null);
  const [busyTrack, setBusyTrack] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [storageWarning, setStorageWarning] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const activeTrackId = useRef<string | null>(null);
  const playbackAttempt = useRef(0);
  const urls = useRef(new Set<string>());
  const lifecycle = useRef(0);
  const audition = useRef(onAuditionStart);
  audition.current = onAuditionStart;
  const activeTrack = tracks.find(track => track.id === activeId);

  function releaseUrl(url: string) { URL.revokeObjectURL(url); urls.current.delete(url); }
  function withUrl(track: StoredAudioTrack): PlayableTrack {
    const objectUrl = URL.createObjectURL(track.blob);
    urls.current.add(objectUrl);
    return { ...track, objectUrl };
  }

  useEffect(() => {
    const current = ++lifecycle.current;
    let alive = true;
    loadLocalAudio().then(result => {
      if (!alive || lifecycle.current !== current) return;
      setTracks(result.tracks.map(withUrl));
      setStorageWarning(!result.storageAvailable || result.tracks.some(track => !track.persistent));
      setReady(true);
    });
    const pause = () => { playbackAttempt.current += 1; audio.current?.pause(); };
    window.addEventListener("zimo-pause-upload-audio", pause);
    return () => {
      alive = false;
      lifecycle.current += 1;
      playbackAttempt.current += 1;
      window.removeEventListener("zimo-pause-upload-audio", pause);
      audio.current?.pause();
      for (const url of urls.current) URL.revokeObjectURL(url);
      urls.current.clear();
    };
  }, []);

  async function upload(scene: AudioScene, files: FileList | null) {
    if (!files?.length || uploading) return;
    const current = lifecycle.current;
    setUploading(scene);
    setNotice("");
    const errors: string[] = [];
    let accepted = 0;
    try {
      for (const file of Array.from(files)) {
        if (lifecycle.current !== current) break;
        const error = validateAudioFile(file);
        if (error) { errors.push(`${file.name}: ${error}`); continue; }
        const id = globalThis.crypto?.randomUUID?.() ?? `track-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
        const record = { id, scene, title: file.name.replace(/\.[^.]+$/, "").slice(0, 100) || "Untitled track", filename: file.name, size: file.size, mimeType: file.type, createdAt: Date.now(), blob: file };
        const persistent = await saveLocalAudio(record);
        if (lifecycle.current !== current) break;
        const playable = withUrl({ ...record, persistent });
        setTracks(previous => [...previous, playable]);
        if (!persistent) setStorageWarning(true);
        accepted += 1;
      }
      if (lifecycle.current === current) setNotice(errors.length ? `${accepted ? `${accepted} track${accepted === 1 ? "" : "s"} added. ` : ""}${errors.join(" ")}` : `${accepted} track${accepted === 1 ? "" : "s"} added to ${scene === "run" ? "Run" : "Strength"}.`);
    } finally { if (lifecycle.current === current) setUploading(null); }
  }

  async function rename(track: PlayableTrack, title: string) {
    const nextTitle = title.trim().slice(0, 100) || track.title;
    if (nextTitle === track.title) return;
    const current = lifecycle.current;
    setBusyTrack(track.id);
    const record = { ...storedTrack(track), title: nextTitle };
    const persistent = await saveLocalAudio(record);
    if (lifecycle.current !== current) return;
    setTracks(previous => previous.map(item => item.id === track.id ? { ...item, title: nextTitle, persistent } : item));
    if (!persistent) setStorageWarning(true);
    setBusyTrack(null);
    setNotice("Track title updated.");
  }

  async function remove(track: PlayableTrack) {
    const current = lifecycle.current;
    setBusyTrack(track.id);
    if (activeId === track.id) {
      playbackAttempt.current += 1;
      audio.current?.pause();
      audio.current?.removeAttribute("src");
      audio.current?.load();
      setPlayingId(null);
      setActiveId(null);
      activeTrackId.current = null;
    }
    const persistent = await removeLocalAudio(track.id);
    if (lifecycle.current !== current) return;
    releaseUrl(track.objectUrl);
    setTracks(previous => previous.filter(item => item.id !== track.id));
    if (!persistent && track.persistent) setStorageWarning(true);
    setBusyTrack(null);
    setNotice(persistent || !track.persistent ? "Track removed from this collection." : "Removed for this visit. Browser storage could not save the removal.");
  }

  async function play(track: PlayableTrack) {
    const element = audio.current;
    if (!element) return;
    const attempt = ++playbackAttempt.current;
    if (playingId === track.id) { element.pause(); return; }
    audition.current?.();
    element.pause();
    setPlayingId(null);
    setNotice("");
    if (activeTrackId.current !== track.id) { element.src = track.objectUrl; activeTrackId.current = track.id; setActiveId(track.id); }
    try { await element.play(); }
    catch { if (playbackAttempt.current === attempt) setNotice("This file could not play. Try an MP3 or WAV version."); }
  }

  return <section className="mu-panel" aria-labelledby={`${panelId}-title`}>
    <div className="mu-heading">
      <div><div className="eyebrow muted">YOUR TWO COLLECTIONS</div><h2 id={`${panelId}-title`}>Bring your own sound.</h2><p>Start with a few tracks for Run and Strength.</p></div>
      <span className="mu-total"><FileAudio size={15} />{tracks.length} {tracks.length === 1 ? "track" : "tracks"}</span>
    </div>
    <div className="mu-collections">{categories.map(category => {
      const Icon = category.icon;
      const collection = tracks.filter(track => track.scene === category.id);
      return <article className={`mu-collection mu-${category.id}`} key={category.id}>
        <div className="mu-category-heading"><span className="mu-category-icon"><Icon size={23} /></span><div><h3>{category.title}</h3><p>{category.description}</p></div><span className="mu-count">{collection.length.toString().padStart(2, "0")}</span></div>
        <label className={`mu-upload ${!ready || uploading ? "is-disabled" : ""}`}>
          <Upload size={19} /><span>{uploading === category.id ? "Adding your tracks…" : `Upload ${category.title} music`}</span>
          <input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.webm" multiple disabled={!ready || uploading !== null} aria-label={`Upload ${category.title} music`} onChange={event => { void upload(category.id, event.target.files); event.target.value = ""; }} />
        </label>
        <span className="mu-format-note">MP3, WAV, M4A, OGG · Up to 50 MB per file</span>
        {collection.length ? <ul className="mu-track-list">{collection.map(track => <li key={track.id}>
          <button className="mu-play" type="button" onClick={() => void play(track)} aria-label={`${playingId === track.id ? "Pause" : "Play"} ${track.title}`}>{playingId === track.id ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}</button>
          <div className="mu-track-copy"><form onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget); void rename(track, String(data.get("title") ?? "")); }}>
            <input key={track.title} name="title" defaultValue={track.title} maxLength={100} required aria-label={`Title for ${track.filename}`} disabled={busyTrack !== null} /><button type="submit" className="mu-save-title" disabled={busyTrack !== null} aria-label={`Save title for ${track.filename}`}><Check size={14} /></button>
          </form><span>{category.title} · {sizeLabel(track.size)} · {track.persistent ? "On this device" : "This visit only"}</span></div>
          <button className="mu-remove" type="button" onClick={() => void remove(track)} aria-label={`Remove ${track.title}`} disabled={busyTrack !== null}><Trash2 size={15} /></button>
        </li>)}</ul> : <p className="mu-empty">{ready ? `Your ${category.title} collection starts with one track.` : "Opening your collection…"}</p>}
      </article>;
    })}</div>
    <div className="mu-player" hidden={!activeTrack}><span>{activeTrack ? `${activeTrack.scene === "run" ? "Run" : "Strength"} / ${activeTrack.title}` : "Your uploaded track"}</span><audio ref={audio} controls preload="metadata" aria-label="Uploaded music player" onPlay={() => { audition.current?.(); setPlayingId(activeTrackId.current); }} onPause={() => setPlayingId(null)} onEnded={() => setPlayingId(null)} onError={() => { setPlayingId(null); setNotice("This file could not play. Try an MP3 or WAV version."); }} /></div>
    {notice && <p className="mu-notice" role="status">{notice}</p>}
    {storageWarning && <p className="mu-storage-warning" role="status">{sessionNotice}</p>}
    <p className="mu-storage-note">Saved on this device. Uploading here does not publish music to visitors.</p>
  </section>;
}
