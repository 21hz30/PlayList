/** Original browser-synthesized examples. These are not recordings by Zimo. */
export type Scene = "run" | "strength";
export function isScene(value: unknown): value is Scene { return value === "run" || value === "strength"; }
export type Vibe = "soft" | "balanced" | "driven";

export type Track = {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  /** Relative musical energy, from 0 to 1. */
  energy: number;
  scene: Scene[];
  color: string;
  seed: number;
  note: string;
  source: "demo" | "custom" | "mix";
  audioSrc?: string;
  seconds?: number;
  tempoLabel?: string;
  style?: string;
  url?: string;
};

export type Session = {
  id: string;
  title: string;
  scene: Scene;
  minutes: number;
  vibe: Vibe;
  trackIds: string[];
  note: string;
  createdAt: number;
};

export const sceneLabels: Record<Scene, string> = {
  run: "Run",
  strength: "Strength",
};

export const DEMO_TRACKS: Track[] = [
  { id: "demo-first", title: "First Steps", artist: "Synth demo", bpm: 108, energy: 0.38, scene: ["run"], color: "#f2c986", seed: 53, note: "Start moving with an easy rhythm.", source: "demo" },
  { id: "demo-street", title: "Open Streets", artist: "Synth demo", bpm: 120, energy: 0.65, scene: ["run", "strength"], color: "#dc9d82", seed: 67, note: "Clear drums and a bright sense of motion.", source: "demo" },
  { id: "demo-motion", title: "Motion Blur", artist: "Synth demo", bpm: 128, energy: 0.82, scene: ["run"], color: "#c3c79b", seed: 79, note: "A fuller rhythm carries the middle section.", source: "demo" },
  { id: "demo-home", title: "Home Stretch", artist: "Synth demo", bpm: 102, energy: 0.3, scene: ["run"], color: "#a9cbd0", seed: 83, note: "Keep the groove as the music winds down.", source: "demo" },
  { id: "demo-ground", title: "Groundwork", artist: "Synth demo", bpm: 100, energy: 0.45, scene: ["strength"], color: "#c1b6a5", seed: 97, note: "Bass and drums set a grounded opening.", source: "demo" },
  { id: "demo-weight", title: "Heavy Light", artist: "Synth demo", bpm: 116, energy: 0.74, scene: ["strength"], color: "#e8ad89", seed: 101, note: "Weighty bass with a bright melodic touch.", source: "demo" },
  { id: "demo-pulse", title: "Steady Pulse", artist: "Synth demo", bpm: 124, energy: 0.9, scene: ["strength", "run"], color: "#acb7d0", seed: 113, note: "A steady beat keeps things moving.", source: "demo" },
  { id: "demo-reset", title: "Soft Reset", artist: "Synth demo", bpm: 94, energy: 0.28, scene: ["strength"], color: "#d4c6a4", seed: 127, note: "Fewer layers for an easy landing.", source: "demo" },
];

const sceneTitles: Record<Scene, string> = {
  run: "Find your stride",
  strength: "Find your drive",
};

/** Update only known prototype copy; preserve titles and notes written by users. */
export function localizeLegacySession(session: Session): Session {
  const titles: Record<string, string> = {
    "让脚步遇见节奏": sceneTitles.run,
    "找到今天的推动感": sceneTitles.strength,
  };
  const notes: Record<string, string> = {
    "从轻一点的声音进入，中段增加层次，再慢慢收束。你可以随时调整这段音乐。": "Start softly, build through the middle, and ease into the finish. Make this session your own.",
    "这个场景还没有专属选曲，先从现有曲库为你组合一段音乐。": "No tracks are tagged for this activity yet. Here is a selection from your library.",
  };
  return {
    ...session,
    title: Object.hasOwn(titles, session.title) ? titles[session.title] : session.title,
    note: Object.hasOwn(notes, session.note) ? notes[session.note] : session.note,
  };
}

/** Keep only the two current activities when restoring an older browser library. */
export function restoreCustomTracks(value: unknown): Track[] {
  if (!Array.isArray(value)) return [];
  const restored: Track[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || item.source !== "custom" || typeof item.id !== "string" || !item.id
      || typeof item.title !== "string" || !item.title.trim() || !Array.isArray(item.scene)) continue;
    const scene: Scene[] = [...new Set<Scene>(item.scene.filter(isScene))];
    if (!scene.length || typeof item.url !== "string") continue;
    try { if (!["https:", "http:"].includes(new URL(item.url).protocol)) continue; } catch { continue; }
    restored.push({
      id: item.id, title: item.title, artist: typeof item.artist === "string" ? item.artist : "My picks",
      scene, url: item.url, source: "custom", seed: 0,
      bpm: Number.isFinite(item.bpm) ? item.bpm : 100,
      energy: Number.isFinite(item.energy) ? Math.max(0, Math.min(1, item.energy)) : 0.5,
      color: typeof item.color === "string" && /^#[a-f\d]{6}$/i.test(item.color) ? item.color : "#c9d9b8",
      note: typeof item.note === "string" ? item.note : "",
    });
  }
  return [...new Map(restored.map(track => [track.id, track])).values()];
}

/** Old activities and removed demo IDs cannot become an empty or invalid player. */
export function restoreSession(value: unknown, tracks: Track[]): Session | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<Session>;
  if (!isScene(item.scene) || typeof item.id !== "string" || typeof item.title !== "string"
    || !Number.isFinite(item.minutes) || item.minutes! < 5 || item.minutes! > 120
    || !["soft", "balanced", "driven"].includes(item.vibe || "") || !Array.isArray(item.trackIds)) return null;
  const available = new Set(tracks.map(track => track.id));
  const trackIds = [...new Set(item.trackIds.filter((id): id is string => typeof id === "string" && available.has(id)))];
  if (!trackIds.length) return null;
  return localizeLegacySession({
    id: item.id, title: item.title, scene: item.scene, minutes: item.minutes!, vibe: item.vibe!, trackIds,
    note: typeof item.note === "string" ? item.note : "", createdAt: Number.isFinite(item.createdAt) ? item.createdAt! : 0,
  });
}

export function buildSession(scene: Scene, minutes: number, vibe: Vibe, tracks: Track[]): Session {
  const unique = [...new Map(tracks.filter((track) => track.id).map((track) => [track.id, track])).values()];
  if (!unique.length) throw new Error("Your library is empty. Add a track to get started.");
  const safeMinutes = Number.isFinite(minutes) ? Math.max(5, Math.min(120, Math.round(minutes))) : 30;
  const matching = unique.filter((track) => track.scene.includes(scene));
  const pool = matching.length ? matching : unique;
  const target = { soft: 0.25, balanced: 0.5, driven: 0.8 }[vibe];
  const ranked = [...pool].sort((a, b) => Math.abs(a.energy - target) - Math.abs(b.energy - target) || a.id.localeCompare(b.id));
  const withinPreference = ranked.filter((track) => Math.abs(track.energy - target) <= 0.3);
  const candidates = withinPreference.length >= 3 ? withinPreference : ranked.slice(0, 3);
  const count = Math.min(candidates.length, Math.max(3, Math.min(8, Math.ceil(safeMinutes / 6))));
  const selected = candidates.slice(0, count)
    .sort((a, b) => a.energy - b.energy || a.id.localeCompare(b.id));
  // Open gently, build through the middle, then return to a lower-energy close.
  const closing = selected.length >= 3 ? selected.splice(1, 1)[0] : null;
  if (closing) selected.push(closing);
  return {
    id: typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    title: sceneTitles[scene],
    scene,
    minutes: safeMinutes,
    vibe,
    trackIds: selected.map((track) => track.id),
    note: matching.length
      ? "Start softly, build through the middle, and ease into the finish. Make this session your own."
      : "No tracks are tagged for this activity yet. Here is a selection from your library.",
    createdAt: Date.now(),
  };
}

/** Small original synth loops for the prototype; never imitates a linked recording. */
export class DemoAudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private sources = new Map<AudioScheduledSourceNode, AudioNode[]>();
  private generation = 0;
  private volume = 0.55;
  private disposed = false;
  private pendingSuspend: Promise<void> = Promise.resolve();

  /** Call directly inside an interaction handler, before React schedules effects. */
  async unlock(): Promise<void> {
    if (this.disposed) throw new Error("The player is closed. Please reopen the page.");
    const context = this.getContext();
    try {
      // Creation and resume both happen before the first await so browsers see
      // the user's activation. This does not start, stop, or replace any track.
      await context.resume();
    } catch (error) {
      if (this.disposed) return;
      throw error;
    }
  }

  async play(track: Track): Promise<void> {
    if (this.disposed) throw new Error("The player is closed. Please reopen the page.");
    this.pause();
    if (track.source === "custom") throw new Error("Listen to this track through its original link.");
    const generation = this.generation;
    const context = this.getContext();
    try {
      await this.pendingSuspend;
      if (generation !== this.generation || this.disposed) return;
      await context.resume();
    } catch (error) {
      // A superseded play can reject after a newer track has started or after
      // React unmounted the player. It must not fail the new UI's playback.
      if (generation !== this.generation || this.disposed) return;
      throw error;
    }
    if (generation !== this.generation || this.disposed) return;
    if (context.state !== "running") throw new Error("Press play to enable audio.");
    const bpm = Math.max(40, Math.min(180, Number.isFinite(track.bpm) ? track.bpm : 80));
    const energy = Math.max(0, Math.min(1, track.energy));
    const seed = Number.isFinite(track.seed) ? Math.abs(Math.floor(track.seed)) : 11;
    const stepDuration = 60 / bpm / 2;
    const rootMidi = [48, 50, 53, 55][seed % 4];
    const progression = [0, 5, 9, 7];
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    let step = 0;
    let nextTime = context.currentTime + 0.05;

    const schedule = () => {
      if (generation !== this.generation || context.state !== "running") return;
      // A backgrounded tab must not burst through every missed beat on return.
      if (nextTime < context.currentTime - 0.1) nextTime = context.currentTime + 0.03;
      while (nextTime < context.currentTime + 0.12) {
        const chordIndex = Math.floor(step / 16) % progression.length;
        const chordRoot = rootMidi + progression[chordIndex];
        const inBar = step % 8;
        if (step % 16 === 0) {
          const notes = chordIndex === 2 ? [0, 3, 7, 10] : [0, 4, 7, 11];
          for (const interval of notes) {
            this.tone(chordRoot + interval, nextTime, stepDuration * 15.4, 0.025, "sine", 0.25);
          }
        }
        if (inBar === 0 || inBar === 4 || (energy > 0.6 && inBar % 2 === 0)) {
          this.kick(nextTime, 0.12 + energy * 0.12);
        }
        if (energy > 0.18 && (inBar === 2 || inBar === 6)) this.hat(nextTime, 0.025 + energy * 0.028, 0.1);
        if (energy > 0.5 && inBar % 2 === 1) this.hat(nextTime, 0.018, 0.04);
        if (inBar === 0 || inBar === 4) this.tone(chordRoot - 12, nextTime, stepDuration * 1.6, 0.07, "sine", 0.015);
        if ((step + seed) % (energy > 0.6 ? 2 : 3) === 0) {
          const index = (Math.floor(step / 2) * 3 + seed + chordIndex) % scale.length;
          this.tone(rootMidi + 12 + scale[index], nextTime, stepDuration * 1.65, 0.028 + energy * 0.012, "triangle", 0.02);
        }
        step += 1;
        nextTime += stepDuration;
      }
    };
    schedule();
    this.timer = setInterval(schedule, 30);
  }

  pause(): void {
    this.generation += 1;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    for (const [source, nodes] of this.sources) {
      source.onended = null;
      try { source.stop(); } catch { /* A source may already have ended. */ }
      for (const node of nodes) node.disconnect();
    }
    this.sources.clear();
    if (this.context && this.context.state !== "closed") {
      this.pendingSuspend = this.context.suspend().catch(() => undefined);
    }
  }

  setVolume(value: number): void {
    this.volume = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0.55;
    if (this.master && this.context) this.master.gain.setTargetAtTime(this.volume * 0.7, this.context.currentTime, 0.025);
  }

  dispose(): void {
    this.pause();
    this.disposed = true;
    this.master?.disconnect();
    this.compressor?.disconnect();
    if (this.context && this.context.state !== "closed") void this.context.close().catch(() => undefined);
    this.context = null;
    this.master = null;
    this.compressor = null;
    this.noise = null;
  }

  private getContext(): AudioContext {
    if (this.context) return this.context;
    if (typeof window === "undefined") throw new Error("Open this page in a browser to listen.");
    const AudioContextConstructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextConstructor) throw new Error("This browser does not support Web Audio. Please try another browser.");
    this.context = new AudioContextConstructor();
    this.master = this.context.createGain();
    this.master.gain.value = this.volume * 0.7;
    this.compressor = this.context.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.ratio.value = 4;
    this.master.connect(this.compressor);
    this.compressor.connect(this.context.destination);
    this.noise = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
    const samples = this.noise.getChannelData(0);
    let state = 107;
    for (let index = 0; index < samples.length; index += 1) {
      state = (state * 16807) % 2147483647;
      samples[index] = (state / 2147483647) * 2 - 1;
    }
    return this.context;
  }

  private register(source: AudioScheduledSourceNode, nodes: AudioNode[], start: number, stop: number): void {
    this.sources.set(source, nodes);
    source.onended = () => {
      this.sources.delete(source);
      for (const node of nodes) node.disconnect();
    };
    source.start(start);
    source.stop(stop);
  }

  private tone(midi: number, start: number, duration: number, volume: number, waveform: OscillatorType, attack: number): void {
    const context = this.context!;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = waveform;
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(attack, duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.master!);
    this.register(oscillator, [oscillator, gain], start, start + duration + 0.02);
  }

  private kick(start: number, volume: number): void {
    const context = this.context!;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.setValueAtTime(130, start);
    oscillator.frequency.exponentialRampToValueAtTime(42, start + 0.13);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
    oscillator.connect(gain);
    gain.connect(this.master!);
    this.register(oscillator, [oscillator, gain], start, start + 0.26);
  }

  private hat(start: number, volume: number, duration: number): void {
    const context = this.context!;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noise;
    filter.type = "highpass";
    filter.frequency.value = 7200;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    this.register(source, [source, filter, gain], start, start + duration + 0.01);
  }
}
