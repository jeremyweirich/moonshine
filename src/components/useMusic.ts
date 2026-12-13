import { useEffect, useRef } from "react";
import { TUNING } from "../data/tuning";

/**
 * Loops the track at `src` while `on`. A new track starts from the top; the same track keeps playing where it was.
 * Browsers won't play sound before the player touches the page, so until then it waits for the first tap or key.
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
    window.addEventListener("pointerdown", play);
    window.addEventListener("keydown", play);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pointerdown", play);
      window.removeEventListener("keydown", play);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [src, on]);

  useEffect(() => () => audio.current?.pause(), []);
}
