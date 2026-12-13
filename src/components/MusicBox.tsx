import { useState } from "react";
import { playsWhere, TRACKS, type Track } from "../data/music";

// The music box tab of the card library: every track, where it plays, and the prompt it was generated from.
// Playing one here replaces the background music until it's stopped or the library is left.

export function MusicBox({ playing, onPlay }: { playing: Track | null; onPlay: (t: Track | null) => void }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (t: Track) => {
    navigator.clipboard?.writeText(t.prompt).then(
      () => setCopied(t.title),
      () => {},
    );
  };
  return (
    <main className="library-list music-box">
      {Object.values(TRACKS).map((t: Track) => {
        const on = playing === t;
        return (
          <section key={t.title} className="library-section track">
            <h2>
              {t.title}
              <button className={`track-play ${on ? "on" : ""}`} onClick={() => onPlay(on ? null : t)} aria-label={on ? `Stop ${t.title}` : `Play ${t.title}`}>
                {on ? "■ Stop" : "▶ Play"}
              </button>
            </h2>
            <p className="muted small">{playsWhere(t) || "Not used yet"}</p>
            <p className="track-prompt">{t.prompt}</p>
            <button className="track-copy" onClick={() => copy(t)}>
              {copied === t.title ? "Copied" : "Copy prompt"}
            </button>
          </section>
        );
      })}
    </main>
  );
}
