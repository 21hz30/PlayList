import { buildSession, type Scene, type Track, type Vibe } from "@/lib/music";
import { WORKOUT_COLLECTIONS } from "@/lib/workout-mixes";

const vibeEnergy = { soft: 0.25, balanced: 0.5, driven: 0.8 };
const activities = ["run", "strength"] as const;

export const ZIMO_TRACKS: Track[] = activities.flatMap(scene => {
  const collection = WORKOUT_COLLECTIONS[scene];
  return collection.mixes.map((mix, index) => ({
    id: `zimo-${scene}-${index + 1}`,
    title: mix.title,
    artist: "Zimo",
    source: "mix",
    scene: [scene],
    energy: vibeEnergy[mix.vibe],
    bpm: mix.bpm,
    color: collection.color,
    seed: 0,
    audioSrc: mix.src,
    seconds: mix.seconds,
    tempoLabel: mix.tempo,
    style: mix.style,
    note: mix.cue,
  }));
});

export function buildWorkoutSession(scene: Scene, minutes: number, vibe: Vibe) {
  const session = buildSession(scene, minutes, vibe, ZIMO_TRACKS);
  const target = vibeEnergy[vibe];
  const mixes = ZIMO_TRACKS.filter(mix => mix.scene.includes(scene))
    .sort((left, right) => Math.abs(left.energy - target) - Math.abs(right.energy - target));
  const trackIds: string[] = [];
  let remaining = session.minutes * 60;
  for (const mix of mixes) {
    trackIds.push(mix.id);
    remaining -= mix.seconds ?? 0;
    if (remaining <= 0) break;
  }
  return { ...session, trackIds, note: "Zimo’s mixes for your chosen activity, duration, and musical energy." };
}

export function sessionTimeline(queue: Track[], seconds: number) {
  let remaining = seconds;
  const durations = queue.map((track, index) => {
    const duration = Math.min(track.seconds ?? Infinity, remaining / (queue.length - index));
    remaining -= duration;
    return duration;
  });

  // Use spare time in earlier mixes if a later recording is shorter than its share.
  for (let i = durations.length - 1; i >= 0 && remaining > 0; i--) {
    const extra = Math.min(remaining, (queue[i].seconds ?? Infinity) - durations[i]);
    durations[i] += extra;
    remaining -= extra;
  }

  let start = 0;
  return durations.map(duration => {
    const stop = start + duration;
    const range = { start, stop, duration };
    start = stop;
    return range;
  });
}
