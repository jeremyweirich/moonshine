import moonlitPentatonic from "../assets/music/moonlit-pentatonic.mp3";
import nightWandersOn from "../assets/music/night-wanders-on.mp3";

// Background music: one track per part of the game. Originals (WAV) are in D:\Music\Games\Zodiac;
// the MP3s here are encoded from them with ffmpeg (-q:a 5). Islands 2 and 3 share island 1's track for now.

export type MusicCue = "title" | "island1" | "island2" | "island3" | "final";

export const MUSIC: Record<MusicCue, string> = {
  title: moonlitPentatonic,
  island1: nightWandersOn,
  island2: nightWandersOn,
  island3: nightWandersOn,
  final: moonlitPentatonic,
};
