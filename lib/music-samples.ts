import { WORKOUT_COLLECTIONS } from "@/lib/workout-mixes";

export type MusicSample = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  language: string;
  kind: "instrumental" | "song" | "collection";
  src?: string;
  duration?: number;
  lyrics?: string;
};

export const MUSIC_SAMPLES: MusicSample[] = Object.entries(WORKOUT_COLLECTIONS).map(([id, collection]) => ({
  id,
  title: collection.label + " Collection",
  subtitle: collection.mixes[0].title,
  description: collection.description,
  language: "Mixed by Zimo",
  kind: "collection",
  src: collection.mixes[0].src,
  duration: collection.mixes[0].seconds,
}));
