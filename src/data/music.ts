import moonlitMarsh from "../assets/music/moonlit-marsh.mp3";
import moonlitPentatonic from "../assets/music/moonlit-pentatonic.mp3";
import nightWandersOn from "../assets/music/night-wanders-on.mp3";
import starsUnbound from "../assets/music/stars-unbound.mp3";
import { FINAL_FLOOR, FLOORS_PER_ISLAND } from "./islands";

// Background music. Originals (WAV) are in D:\Music\Games\Zodiac; the MP3s here are encoded from them with
// ffmpeg (-q:a 5). Each track keeps the prompt it was generated from, for the music box in the card library.

export interface Track {
  title: string;
  src: string;
  prompt: string;
}

export const TRACKS = {
  moonlitPentatonic: {
    title: "Moonlit Pentatonic",
    src: moonlitPentatonic,
    prompt:
      "Cinematic fantasy, gentle 70 bpm wistful and mysterious moonlit night sway; D minor Eastern pentatonic phrases in a loopable game title screen arrangement; solo felt piano melody, celesta and music box twinkles, harp arpeggios, guzheng accents, slow swelling string orchestra and soft choir pads; instrumental",
  },
  nightWandersOn: {
    title: "Night Wanders On",
    src: nightWandersOn,
    prompt:
      "Orchestral adventure theme, swirling harp and string ostinatos carry a low clarinet and oboe melody, with celesta shimmers and soft frame drum; E dorian shifts from major to minor, leaving an uneasy undercurrent; seamless loopable game music; instrumental; 95 bpm, curious and wondering, ‑brass, ‑taiko, ‑timpani, ‑drums, ‑choir, ‑epic, ‑bombastic, ‑vocals",
  },
  moonlitMarsh: {
    title: "Moonlit Marsh",
    src: moonlitMarsh,
    prompt:
      "Fantasy instrumental, slow, eerie, hypnotic and patient at 72 bpm in A minor; instrumental; distant bell tones recur with widely spaced delays, short reflections drifting through humid and heavy air, each gap long enough for a final decay to cross the loop seam; low bowed double bass drones and sliding cello beneath muted plucked harp, soft marimba and kalimba, sparse celesta glimmers like fireflies, breathy low flute, and a subtle hand drum heartbeat; beautiful but uneasy, ‑brass, ‑taiko, ‑timpani, ‑drums, ‑choir, ‑epic, ‑bombastic, ‑vocals",
  },
  starsUnbound: {
    title: "Stars Unbound",
    src: starsUnbound,
    prompt:
      "Experimental instrumental, broken music box, detuned toy piano and prepared piano tangled with stuttering celesta loops, reversed chimes, plucked glass harp, nervous pizzicato violin and skittering glitch percussion; frantic 165 bpm in F# minor, uneven 7/8 with sudden tempo lurches; granular shimmer and lo-fi tape warble, fragile and off-balance, loopable game-music phrasing that crumbles into sparkling fragments, ‑orchestra, ‑brass, ‑choir, ‑epic, ‑cinematic, ‑taiko, ‑vocals, ‑smooth",
  },
} satisfies Record<string, Track>;

export type MusicCue = "title" | "floorsA" | "floorsB" | "islandBoss" | "final";

/** What plays where. */
export const MUSIC: Record<MusicCue, Track> = {
  title: TRACKS.moonlitPentatonic,
  floorsA: TRACKS.nightWandersOn,
  floorsB: TRACKS.moonlitMarsh,
  islandBoss: TRACKS.starsUnbound,
  final: TRACKS.moonlitPentatonic,
};

/**
 * The cue for a floor: each island's boss floor (4, 8, 12) gets the island-boss track; the other floors take turns
 * between two tracks (1: A, 2: B, 3: A, 5: B, 6: A, …); the final boss has its own.
 */
export function floorCue(floor: number): MusicCue {
  if (floor >= FINAL_FLOOR) return "final";
  if (floor % FLOORS_PER_ISLAND === 0) return "islandBoss";
  const before = floor - 1 - Math.floor((floor - 1) / FLOORS_PER_ISLAND);
  return before % 2 === 0 ? "floorsA" : "floorsB";
}

const floorsFor = (cue: MusicCue) => Array.from({ length: FINAL_FLOOR - 1 }, (_, i) => i + 1).filter((f) => floorCue(f) === cue);

const CUE_LABEL: Record<MusicCue, string> = {
  title: "Title",
  floorsA: `Floors ${floorsFor("floorsA").join(", ")}`,
  floorsB: `Floors ${floorsFor("floorsB").join(", ")}`,
  islandBoss: `Island boss floors (${floorsFor("islandBoss").join(", ")})`,
  final: "Final boss",
};

/** Where a track plays, e.g. "Title · Final boss". */
export const playsWhere = (t: Track) =>
  (Object.keys(MUSIC) as MusicCue[])
    .filter((c) => MUSIC[c] === t)
    .map((c) => CUE_LABEL[c])
    .join(" · ");
