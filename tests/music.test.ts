import { describe, expect, it } from "vitest";
import { floorCue, MUSIC, playsWhere } from "../src/data/music";

describe("music", () => {
  it("floors take turns between two tracks, island boss floors get their own, and the final boss its own", () => {
    const cues = Array.from({ length: 13 }, (_, i) => floorCue(i + 1));
    expect(cues).toEqual(["floorsA", "floorsB", "floorsA", "islandBoss", "floorsB", "floorsA", "floorsB", "islandBoss", "floorsA", "floorsB", "floorsA", "islandBoss", "final"]);
    expect(playsWhere(MUSIC.islandBoss)).toBe("Island boss floors (4, 8, 12)");
  });
});
