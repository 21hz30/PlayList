export type WorkoutCollectionId = "run" | "strength";

export const WORKOUT_COLLECTIONS = {
  run: {
    label: "Run",
    color: "#d5f36b",
    description: "DJ mixes for finding your stride.",
    mixes: [
      { title: "Run Set 1", src: "/music/workout/run-set-1.m4a", seconds: 3808, bpm: 123, tempo: "≈123 BPM", style: "Steady dance groove", vibe: "balanced", cue: "About 185 steps/min at three steps every two beats. Try it if it matches your usual cadence." },
      { title: "Run Set 2", src: "/music/workout/run-set-2.m4a", seconds: 3330, bpm: 120, tempo: "≈120 BPM", style: "Even, bass-led pulse", vibe: "soft", cue: "About 180 steps/min at three steps every two beats. Try it if it matches your usual cadence." },
      { title: "Run Set 3", src: "/music/workout/run-set-3.m4a", seconds: 3546, bpm: 124, tempo: "≈123–125 BPM", style: "Brisk, bass-forward groove", vibe: "driven", cue: "About 185–188 steps/min at three steps every two beats. Try it if it matches your usual cadence." },
    ],
  },
  strength: {
    label: "Strength",
    color: "#94bcff",
    description: "Zimo’s Cardio Sets, made for strength training.",
    mixes: [
      { title: "Cardio Set 1", src: "/music/workout/cardio-set-1.m4a", seconds: 3198, bpm: 126, tempo: "≈121–132 BPM", style: "Dance pulse that builds", vibe: "driven", cue: "A rising pulse for working sets. Follow your planned lifting tempo and rest between sets." },
      { title: "Cardio Set 2", src: "/music/workout/cardio-set-2.m4a", seconds: 3779, bpm: 125, tempo: "≈121–130 BPM", style: "Steady dance groove with tempo changes", vibe: "balanced", cue: "A consistent feel across working sets. Use your planned rep tempo and rest." },
      { title: "Cardio Set 3", src: "/music/workout/cardio-set-3.m4a", seconds: 3460, bpm: 100, tempo: "≈90–105 and 120–135 BPM", style: "Varied grooves and tempo shifts", vibe: "soft", cue: "The lower-tempo stretches suit a warm-up. Keep reps at your chosen pace as the music speeds up." },
    ],
  },
} as const;

export function formatMixDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = String(Math.floor(seconds % 60)).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${remainder}` : `${minutes}:${remainder}`;
}
