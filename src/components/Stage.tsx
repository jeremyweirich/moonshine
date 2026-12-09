import { useEffect, useState, type ReactNode } from "react";

export const STAGE_W = 390;
export const STAGE_H = 844;

const fit = () => Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);

/**
 * A fixed 390×844 design canvas, scaled to fit the screen and centered.
 * `outside` paints the letterbox around it on screens of another shape.
 */
export function Stage({ className = "", outside, children }: { className?: string; outside: string; children: ReactNode }) {
  const [scale, setScale] = useState(fit);
  useEffect(() => {
    const onResize = () => setScale(fit());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return (
    <div className="stage-fit" style={{ background: outside }}>
      <div className={`stage-box ${className}`} style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
