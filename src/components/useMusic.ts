import { useEffect, useRef } from "react";
import { TUNING } from "../data/tuning";

/** Events that may let the page start sound (which ones count depends on the input). */
const UNLOCK = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;

/**
 * Loops the track at `src` while `on`. A new track starts from the top; the same track keeps playing where it was.
 * Browsers won't play sound before the player touches the page, so until then it retries on every tap and key.
 * It pauses while the tab is hidden (a phone's lock screen, another app).
 */
export function useMusic(src: string, on: boolean) {
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const a = (audio.current ??= new Audio());
    a.loop = true;
    a.volume = TUNING.musicVolume;
    if (a.dataset.src !== src) {
      a.src = src;
      a.dataset.src = src;
    }
    if (!on) {
      a.pause();
      return;
    }
    const play = () => {
      if (!document.hidden) a.play().catch(() => {});
    };
    const onVisibility = () => (document.hidden ? a.pause() : play());
    play();
    // Which events let a page start sound differs by input: a mouse press counts, but a finger only counts when it
    // lifts (pointerup / touchend / click). Listen to all of them so the first tap of either kind starts the music.
    for (const ev of UNLOCK) window.addEventListener(ev, play);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      for (const ev of UNLOCK) window.removeEventListener(ev, play);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [src, on]);

  useEffect(() => () => audio.current?.pause(), []);
}
