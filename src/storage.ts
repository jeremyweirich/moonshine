// Every game on jeremyweirich.github.io shares one localStorage, so keys carry this game's prefix.
const PREFIX = "moonshine.";

/** Read a JSON value, or null if it's missing, unreadable or storage is blocked. */
export function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

export function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or blocked (private mode): the game still works, it just won't be remembered.
  }
}
