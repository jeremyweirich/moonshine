import moonlitPentatonic from "../assets/music/moonlit-pentatonic.mp3";

// Background music: one track per part of the game. For now every part plays the same track;
// give a cue its own file here when it has one.

export type MusicCue = "title" | "island1" | "island2" | "island3" | "final";

export const MUSIC: Record<MusicCue, string> = {
  title: moonlitPentatonic,
  island1: moonlitPentatonic,
  island2: moonlitPentatonic,
  island3: moonlitPentatonic,
  final: moonlitPentatonic,
};
