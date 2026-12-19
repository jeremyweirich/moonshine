import { describe, expect, it } from "vitest";
import "./fixtures";
import { ALL_CARDS, cardDef } from "../src/data/cards";
import { cardText, keywordsIn, sheetText } from "../src/game/cards";
import { collectWin, debugAddCard, debugWin, newRun, openNode } from "../src/game/run";
import type { RunState } from "../src/game/types";

// Card text is the card sheet's, word for word, and the keywords it uses come with the sheet's reminder text.

describe("sheet text", () => {
  it("picks one side of each (base | up) pair; '-' or an empty side is nothing", () => {
    expect(sheetText("Dawn: gain (+1/+3 | +2/+6)", false)).toBe("Dawn: gain +1/+3");
    expect(sheetText("Dawn: gain (+1/+3 | +2/+6)", true)).toBe("Dawn: gain +2/+6");
    expect(sheetText("Trigger Target Ally's Dawn effects 2 times. (Exhaust | -)", true)).toBe("Trigger Target Ally's Dawn effects 2 times.");
    expect(sheetText("Give Target Ally Ward. (- | Draw a card.)", false)).toBe("Give Target Ally Ward.");
    expect(sheetText("Side: +(1 | 2)/+(2 | 3).", true)).toBe("Side: +2/+3.");
    expect(sheetText("Chill (2|3) and Poison (3|4)", true)).toBe("Chill 3 and Poison 4");
    expect(sheetText("at most (2 | 3)).", true)).toBe("at most 3).");
    expect(sheetText("Shares damage with Left Ally.\nDawn: gain +1/+2", false)).toBe("Shares damage with Left Ally.\nDawn: gain +1/+2");
  });

  it("every designed card carries its sheet text; heroes read the same promoted, apart from their numbers", () => {
    for (const def of ALL_CARDS.filter((d) => d.id !== "lethargy")) expect(def.text, def.id).toBeTruthy();
    expect(cardText({ uid: 1, id: "crowConductor", up: false })).toBe("Dawn: trigger Left Ally's Dawn effects");
    expect(cardText({ uid: 1, id: "crowConductor", up: true })).toBe("Dawn: trigger Adjacent Allies' Dawn effects");
  });

  it("a card's details explain the keywords it uses, in the Keywords tab's words", () => {
    const words = keywordsIn(cardText({ uid: 1, id: "doubleHarness", up: false })).map(([w]) => w);
    expect(words).toEqual(["Left Ally / Right Ally", "Merge", "Dusk"]);
    expect(keywordsIn("Recover: permanently gain 1 max HP").map(([w]) => w)).toEqual(["Recover", "Permanent"]);
    expect(keywordsIn("Cards 3: heal Left Ally for 1").map(([w]) => w)).toContain("Cards X");
  });
});

describe("Permanent", () => {
  it("a Sprouting Calf's Permanent max HP stays with its card after a won fight", () => {
    let run: RunState = debugAddCard(newRun(3, "ox"), "sproutingCalf", false);
    const calf = run.deck.find((c) => c.id === "sproutingCalf")!;
    const fight = run.nodes.findIndex((n) => n.kind === "fight");
    run = openNode(run, fight).run;
    run = { ...run, fight: { ...run.fight!, permanent: { [calf.uid]: 2 } } };
    run = collectWin(debugWin(run).run);
    expect(run.deck.find((c) => c.uid === calf.uid)!.bonusHp).toBe(2);
    expect(cardDef("sproutingCalf").base.hero!.hp).toBe(10);
  });
});
