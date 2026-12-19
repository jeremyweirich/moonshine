import type { Category, Element } from "../../game/types";

// Small crisp icons (no filters) for card frames and the HUD, on a 24×24 box, in currentColor.

const ELEMENT_PATHS: Record<Element, string> = {
  // A leaf with its midrib cut out.
  wood: "M12 2.5C17.5 6 19.5 11 18 16C16.8 19.8 14.4 21.4 12 21.5C9.6 21.4 7.2 19.8 6 16C4.5 11 6.5 6 12 2.5ZM11.3 8V20.6H12.7V8Z",
  // A flame.
  fire: "M12 2C13 6 17.5 8.5 18.5 13.5C19.4 18 16.3 21.5 12 21.5C7.7 21.5 4.6 18.3 5.4 14C5.9 11.5 7.4 10 8.6 8.2C9 10.2 9.8 11.4 11 12C10.6 8.6 11 5.2 12 2ZM12 14.5C10.4 16 9.7 17.3 10 18.6C10.3 19.6 11.1 20 12 20C13.6 20 14.6 18.6 14.1 17C13.8 16 13 15.3 12 14.5Z",
  // A mountain with a snowline notch.
  earth: "M1.5 20.5L9 6.5L12.4 12.6L15 8.8L22.5 20.5ZM9 9.8L7 13.6L8.6 12.8L10 14.2L10.8 12.6Z",
  // A temple bell.
  metal:
    "M12 2.6C13 2.6 13.6 3.3 13.6 4.2C16.6 5 18 7.8 18 11.2V15.4L20.2 18.2H3.8L6 15.4V11.2C6 7.8 7.4 5 10.4 4.2C10.4 3.3 11 2.6 12 2.6ZM9.6 19.2H14.4C14.4 20.6 13.3 21.6 12 21.6C10.7 21.6 9.6 20.6 9.6 19.2Z",
  // A droplet with a highlight.
  water:
    "M12 2C12 2 4.6 10.6 4.6 15.2A7.4 7.4 0 0 0 19.4 15.2C19.4 10.6 12 2 12 2ZM8.4 14.6C8.4 17 9.6 18.6 11.6 19.2C10 19.6 7.4 18.2 7.4 15.2C7.4 13.6 8 12.4 8.8 11.2C8.6 12.4 8.4 13.4 8.4 14.6Z",
  // An eight-point star.
  astral: "M12 1.5L13.6 8.1L18.7 5.3L15.9 10.4L22.5 12L15.9 13.6L18.7 18.7L13.6 15.9L12 22.5L10.4 15.9L5.3 18.7L8.1 13.6L1.5 12L8.1 10.4L5.3 5.3L10.4 8.1Z",
};

export const ELEMENT_COLOR: Record<Element, string> = {
  wood: "#4E8A3E",
  fire: "#C8482A",
  earth: "#A87A34",
  metal: "#7E8A9A",
  water: "#2E6CA8",
  astral: "#5B4A9E",
};

export const ELEMENT_NAME: Record<Element, string> = { wood: "Wood", fire: "Fire", earth: "Earth", metal: "Metal", water: "Water", astral: "Astral" };

export function ElementIcon({ element, className = "" }: { element: Element; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`icon ${className}`} aria-hidden="true">
      <path d={ELEMENT_PATHS[element]} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/** The element as a colored round badge with the icon in cream; colorless cards get a hollow ring. */
export function ElementBadge({ element }: { element?: Element }) {
  return (
    <span
      className={`el-badge ${element ? `el-${element}` : "el-none"}`}
      style={element ? { background: ELEMENT_COLOR[element] } : undefined}
      title={element ? ELEMENT_NAME[element] : "Colorless"}
    >
      {element && <ElementIcon element={element} />}
    </span>
  );
}

const CATEGORY_PATHS: Record<Category, string> = {
  // A bust: head and shoulders.
  hero: "M12 2.5A4.6 4.6 0 1 1 12 11.7A4.6 4.6 0 1 1 12 2.5ZM3.5 21.5C3.8 16.4 7.4 13.4 12 13.4C16.6 13.4 20.2 16.4 20.5 21.5Z",
  // A four-point spark.
  standard: "M12 1.5Q13 10 22.5 12Q13 14 12 22.5Q11 14 1.5 12Q11 10 12 1.5Z",
  // A helmet with a face opening.
  equipment:
    "M3.5 13.5C3.5 7.4 7.4 2.8 12 2.8C16.6 2.8 20.5 7.4 20.5 13.5V21H14.8V14.6C14.8 13.6 14 12.8 13 12.8H11C10 12.8 9.2 13.6 9.2 14.6V21H3.5ZM11.2 4.2V11.4H12.8V4.2Z",
  // A crescent moon with a closed eye: a bad dream.
  nightmare: "M15.5 2.5A9.5 9.5 0 1 0 21.5 17A8 8 0 1 1 15.5 2.5ZM7.2 12.6Q9.5 15 11.8 12.6L12.8 13.4Q9.5 17 6.2 13.4Z",
};

export function CategoryIcon({ category, className = "" }: { category: Category; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`icon ${className}`} aria-hidden="true">
      <path d={CATEGORY_PATHS[category]} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

const STAT_PATHS = {
  // A short sword, point up.
  attack: "M12 1.5L14.4 5V14H16.8V16H13.2V19.4L14.6 20.6V22H9.4V20.6L10.8 19.4V16H7.2V14H9.6V5Z",
  heart: "M12 21.2C5.6 16.6 2 13 2 8.6C2 5.4 4.4 3 7.4 3C9.4 3 11 4.1 12 5.8C13 4.1 14.6 3 16.6 3C19.6 3 22 5.4 22 8.6C22 13 18.4 16.6 12 21.2Z",
  shield: "M12 1.8L20.5 5V11C20.5 16.2 16.8 20 12 22.2C7.2 20 3.5 16.2 3.5 11V5Z",
  coin: "M12 2A10 10 0 1 1 12 22A10 10 0 1 1 12 2ZM12 5A7 7 0 1 0 12 19A7 7 0 1 0 12 5ZM10 9H14V15H10Z",
  // A bell: Ward rings once and breaks.
  ward: "M12 2.2C12.9 2.2 13.6 2.9 13.6 3.8C16.6 4.6 18.4 7.2 18.4 10.4V14.6L20.6 17.6V19H3.4V17.6L5.6 14.6V10.4C5.6 7.2 7.4 4.6 10.4 3.8C10.4 2.9 11.1 2.2 12 2.2ZM9.6 20.2H14.4A2.4 2.4 0 0 1 9.6 20.2Z",
  // A snowflake.
  chill: "M11 1.5H13V7.2L15.6 4.6L17 6L13 10V11H14L18 7L19.4 8.4L16.8 11H22.5V13H16.8L19.4 15.6L18 17L14 13H13V14L17 18L15.6 19.4L13 16.8V22.5H11V16.8L8.4 19.4L7 18L11 14V13H10L6 17L4.6 15.6L7.2 13H1.5V11H7.2L4.6 8.4L6 7L10 11H11V10L7 6L8.4 4.6L11 7.2Z",
  // A drop with a skull's eyes.
  poison: "M12 1.8C15 6.4 19.2 10.6 19.2 15A7.2 7.2 0 0 1 4.8 15C4.8 10.6 9 6.4 12 1.8ZM9.4 13.2A1.4 1.4 0 1 0 9.4 16A1.4 1.4 0 1 0 9.4 13.2ZM14.6 13.2A1.4 1.4 0 1 0 14.6 16A1.4 1.4 0 1 0 14.6 13.2Z",
  // An hourglass: a boss's countdown in rounds.
  hourglass:
    "M4.5 1.5H19.5V4H18C18 8.2 15.6 10.4 13.6 12C15.6 13.6 18 15.8 18 20H19.5V22.5H4.5V20H6C6 15.8 8.4 13.6 10.4 12C8.4 10.4 6 8.2 6 4H4.5ZM8.2 4C8.4 6.6 10 8.4 12 9.8C14 8.4 15.6 6.6 15.8 4Z",
  // Two cards: a countdown in cards played.
  cards: "M3 6.2L10.6 4.4L11.2 6.8H9V19.2L7.6 19.5ZM10.6 7.6H21V21.6H10.6ZM12.4 9.4V19.8H19.2V9.4Z",
  sun: "M12 7A5 5 0 1 1 12 17A5 5 0 1 1 12 7ZM11 0.8H13V4.6H11ZM11 19.4H13V23.2H11ZM0.8 11H4.6V13H0.8ZM19.4 11H23.2V13H19.4ZM3.4 4.8L4.8 3.4L7.5 6.1L6.1 7.5ZM16.5 17.9L17.9 16.5L20.6 19.2L19.2 20.6ZM3.4 19.2L6.1 16.5L7.5 17.9L4.8 20.6ZM16.5 6.1L19.2 3.4L20.6 4.8L17.9 7.5Z",
} as const;
export type StatIconKind = keyof typeof STAT_PATHS;

export function StatIcon({ kind, className = "" }: { kind: StatIconKind; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`icon ${className}`} aria-hidden="true">
      <path d={STAT_PATHS[kind]} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
