"use client";

import { useRef, useState, type CSSProperties } from "react";
import { Disc3, Dumbbell, Footprints, Pause, Play } from "lucide-react";
import { formatMixDuration, WORKOUT_COLLECTIONS, type WorkoutCollectionId } from "@/lib/workout-mixes";
import "@/app/workout-player.css";

const activities = [
  { id: "run", Icon: Footprints },
  { id: "strength", Icon: Dumbbell },
] as const;

export default function WorkoutPlayer({ initialCollection, isAdmin }: {
  initialCollection: WorkoutCollectionId;
  isAdmin: boolean;
}) {
  const [activity, setActivity] = useState(initialCollection);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const audio = useRef<HTMLAudioElement>(null);
  const collection = WORKOUT_COLLECTIONS[activity];
  const mix = collection.mixes[index];

  function selectCollection(next: WorkoutCollectionId) {
    if (next === activity) return;
    const element = audio.current;
    if (element) {
      element.pause();
      element.src = WORKOUT_COLLECTIONS[next].mixes[0].src;
    }
    setActivity(next);
    setIndex(0);
    setPlaying(false);
    setError("");
  }

  function playMix(nextIndex: number) {
    const element = audio.current;
    if (!element) return;
    if (nextIndex === index && !element.paused) {
      element.pause();
      return;
    }
    const next = collection.mixes[nextIndex];
    setIndex(nextIndex);
    setError("");
    if (element.getAttribute("src") !== next.src) element.src = next.src;
    void element.play().catch((reason: unknown) => {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      setError("Playback couldn’t start. Try pressing play again.");
    });
  }

  return (
    <div className="workout-page" style={{ "--workout-accent": collection.color } as CSSProperties}>
      <header className="workout-header">
        <a className="workout-brand" href="/"><Disc3 size={25} aria-hidden="true" />Zimo Sessions</a>
        <a href={isAdmin ? "/admin" : "/#zimo"}>{isAdmin ? "Zimo’s Studio" : "Meet Zimo"}</a>
      </header>

      <main className="workout-main">
        <h1>Workout <em>mixes.</em></h1>
        <p className="workout-intro">Listen to my full-length DJ sets. <a href={`/app?collection=${activity}`}>Build a workout session</a></p>

        <div className="workout-activities" role="group" aria-label="Workout">
          {activities.map(({ id, Icon }) => (
            <button key={id} aria-pressed={activity === id} onClick={() => selectCollection(id)}>
              <Icon size={20} aria-hidden="true" />{WORKOUT_COLLECTIONS[id].label}
            </button>
          ))}
        </div>

        <section className="workout-deck" aria-label={`${collection.label} mixes`}>
          <div className="workout-now">
            <div className="workout-record" aria-hidden="true"><Disc3 size={45} strokeWidth={1} /></div>
            <div aria-live="polite">
              <span className="workout-label">{collection.label} · Mixed by Zimo</span>
              <h2>{mix.title}</h2>
            </div>
          </div>
          <audio
            ref={audio}
            controls
            preload="none"
            src={WORKOUT_COLLECTIONS[initialCollection].mixes[0].src}
            aria-label={`Play ${mix.title}`}
            onPlay={() => { setPlaying(true); setError(""); }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => { setPlaying(false); setError("This mix couldn’t load. Try another mix or reload the page."); }}
          />
          {error && <p role="status" className="workout-error">{error}</p>}
          <p className="workout-description">{mix.style} · {mix.tempo}</p>
          <p className="workout-description">{mix.cue}</p>
          <ul className="workout-tracks">
            {collection.mixes.map((track, trackIndex) => (
              <li key={track.src}>
                <button
                  onClick={() => playMix(trackIndex)}
                  aria-current={index === trackIndex ? "true" : undefined}
                  aria-label={`${playing && index === trackIndex ? "Pause" : "Play"} ${track.title}`}
                >
                  {playing && index === trackIndex ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
                  <strong>{track.title}</strong>
                  <span>{formatMixDuration(track.seconds)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
