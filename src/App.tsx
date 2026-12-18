import { useCallback, useEffect, useState } from "react";
import { ArtDefs } from "./components/art/ArtDefs";
import { ArtSheet } from "./components/art/ArtSheet";
import { StatIcon } from "./components/art/Icons";
import { IslandScene } from "./components/art/IslandScene";
import { CardLibrary } from "./components/CardLibrary";
import { ClassSelect } from "./components/ClassSelect";
import { TapToStart, TitleScreen } from "./components/TitleScreen";
import { CardList, CardDetail, DebugPanel, DeckDialog, FightOver, GearDialog, Menu, UnitDetail } from "./components/Dialogs";
import { FightScreen, type Pile } from "./components/FightScreen";
import { useMusic } from "./components/useMusic";
import { EndScreen, EventPanel, FloorScreen } from "./components/FloorScreen";
import { FINAL_FLOOR, ISLANDS } from "./data/islands";
import { floorCue, MUSIC, type MusicCue, type Track } from "./data/music";
import { TUNING } from "./data/tuning";
import { randomSeed } from "./game/rng";
import {
  closeEvent,
  collectWin,
  debugAddCard,
  debugAddGold,
  debugJump,
  debugSetHp,
  debugWin,
  eventBless,
  eventPromote,
  eventRefresh,
  eventRemove,
  eventTake,
  eventUpgrade,
  fightChoose,
  fightEndTurn,
  fightPlay,
  bossReward,
  islandFor,
  newRun,
  nextFloor,
  openNode,
  leaveLostFight,
  takeOffGear,
  wearGear,
  type RunResult,
} from "./game/run";
import type { CardInst, PlayTarget, RunState, Step, Unit } from "./game/types";
import { read, write } from "./storage";

type Dialog =
  | { k: "card"; card: CardInst }
  | { k: "unit"; unit: Unit }
  | { k: "list"; title: string; cards: CardInst[]; note?: string }
  | { k: "deck" }
  | { k: "gear"; heroUid: number }
  | { k: "menu" };

/** The `?seed=` in the address, if any. */
function seedParam(): number | undefined {
  const param = new URLSearchParams(location.search).get("seed");
  const n = param === null ? NaN : Number(param);
  return Number.isFinite(n) ? n : undefined;
}

/** Before a run: tap to start (so the title has music), the title, then the spirit select (and the card library, reached from it). */
type Front = "tap" | "title" | "select" | "library" | null;

function loadSpeed(): number {
  const s = read("speed");
  return typeof s === "number" && (TUNING.speeds as readonly number[]).includes(s) ? s : 1;
}

const speedLabel = (s: number) => (s ? `${s}x` : "instant");

/** Music is on unless the player turned it off. */
const loadMusic = () => read("music") !== false;

/** `?art` shows the art reference sheet instead of the game. */
const ART_SHEET = new URLSearchParams(location.search).has("art");

export function App() {
  return (
    <>
      <ArtDefs />
      {ART_SHEET ? <ArtSheet /> : <Game />}
    </>
  );
}

function Game() {
  const [front, setFront] = useState<Front>("tap");
  // The first run of the page uses `?seed=` if given; later ones are random.
  const [pendingSeed, setPendingSeed] = useState(seedParam);
  const [run, setRun] = useState<RunState>(() => newRun(pendingSeed ?? 1));
  const [anim, setAnim] = useState<{ steps: Step[]; i: number } | null>(null);
  const [speed, setSpeed] = useState(loadSpeed);
  const [music, setMusic] = useState(loadMusic);
  // A track picked in the music box, playing instead of the screen's own (even with music turned off).
  const [jukebox, setJukebox] = useState<Track | null>(null);
  const [dialogs, setDialogs] = useState<Dialog[]>([]);
  const [debug, setDebug] = useState(false);
  // Where the island ground meets the hero row in a fight (reported by FightScreen).
  const [horizon, setHorizon] = useState<number | null>(null);

  const step = anim ? anim.steps[anim.i] : null;
  const open = (d: Dialog) => setDialogs((ds) => [...ds, d]);
  const closeTop = useCallback(() => setDialogs((ds) => ds.slice(0, -1)), []);

  const apply = (r: RunResult) => {
    setRun(r.run);
    setAnim(r.steps.length && speed ? { steps: r.steps, i: 0 } : null);
  };

  // Play the step queue back, one event at a time.
  useEffect(() => {
    if (!anim) return;
    const ms = TUNING.anim[anim.steps[anim.i].ev.t] / (speed || 1);
    const t = setTimeout(() => setAnim((a) => (a && a.i + 1 < a.steps.length ? { ...a, i: a.i + 1 } : null)), speed ? ms : 0);
    return () => clearTimeout(t);
  }, [anim, speed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "`") setDebug((d) => !d);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const startRun = (spirit: string) => {
    setRun(newRun(pendingSeed ?? randomSeed(), spirit));
    setPendingSeed(undefined);
    setAnim(null);
    setDialogs([]);
    setFront(null);
  };

  const cycleSpeed = () => {
    const i = TUNING.speeds.indexOf(speed as (typeof TUNING.speeds)[number]);
    const next = TUNING.speeds[(i + 1) % TUNING.speeds.length];
    setSpeed(next);
    write("speed", next);
    if (!next) setAnim(null);
  };

  const fight = run.fight;
  const island = islandFor(run.floor);
  const gold = run.gold + (fight ? (step ? step.view.gold : fight.gold) : 0);
  const hp = fight ? (step ? step.view.playerHp : fight.playerHp) : run.maxHp;
  const theme = ISLANDS[island - 1];
  const sceneHorizon = run.screen === "fight" && horizon !== null ? `${horizon}px` : "66%";
  const fightOver = fight && !anim && fight.status !== "player";
  const cue: MusicCue = front ? "title" : floorCue(run.floor);
  useMusic((jukebox ?? MUSIC[cue]).src, music || !!jukebox);
  const toggleMusic = () => {
    setMusic(!music);
    write("music", !music);
  };

  // The menu without the run's parts (seed, debug, abandoning), for the screens before a run.
  const frontMenu = dialogs.some((d) => d.k === "menu") && (
    <Menu speedLabel={speedLabel(speed)} onSpeed={cycleSpeed} music={music} onMusic={toggleMusic} onClose={closeTop} />
  );
  const menuButton = (
    <button className="front-menu" onClick={() => open({ k: "menu" })} aria-label="Menu">
      ☰
    </button>
  );
  if (front === "tap") return <TapToStart onStart={() => setFront("title")} />;
  if (front === "title")
    return (
      <>
        <TitleScreen onBegin={() => setFront("select")} />
        {menuButton}
        {frontMenu}
      </>
    );
  if (front === "select")
    return (
      <>
        <ClassSelect onBegin={startRun} onBack={() => setFront("title")} onLibrary={() => setFront("library")} />
        {menuButton}
        {frontMenu}
      </>
    );
  if (front === "library")
    return (
      <CardLibrary
        playing={jukebox}
        onPlay={setJukebox}
        onBack={() => {
          setJukebox(null);
          setFront("select");
        }}
      />
    );

  return (
    <div className={`app island-${island}`}>
      <IslandScene island={island} horizon={sceneHorizon} />
      <header className="topbar">
        <span className="gold" key={gold}>
          <StatIcon kind="coin" />
          {gold}
        </span>
        <span className="where">{run.floor >= FINAL_FLOOR ? `${theme.name} · Final boss` : `${theme.name} · Floor ${run.floor}`}</span>
        <span className="hp-top">
          <StatIcon kind="heart" />
          {hp}
        </span>
        {run.screen === "fight" && <button onClick={() => open({ k: "deck" })}>Deck</button>}
        <button onClick={() => open({ k: "menu" })} aria-label="Menu">
          ☰
        </button>
      </header>

      <main className="stage">
        {run.screen === "fight" && fight ? (
          <FightScreen
            fight={fight}
            step={step}
            speed={speed}
            onSpeed={cycleSpeed}
            onPlay={(uid: number, t: PlayTarget) => apply(fightPlay(run, uid, t))}
            onEndTurn={() => apply(fightEndTurn(run))}
            onChoose={(uid: number | null) => apply(fightChoose(run, uid))}
            onCard={(card) => open({ k: "card", card })}
            onUnit={(unit) => open({ k: "unit", unit })}
            onHorizon={setHorizon}
            onPile={(p: Pile) => {
              const v = fight;
              if (p === "draw")
                open({
                  k: "list",
                  title: "Draw pile",
                  cards: [...v.draw].sort((a, b) => a.id.localeCompare(b.id)),
                  note: "Shown in a fixed order, not the draw order.",
                });
              else
                open({
                  k: "list",
                  title: p === "discard" ? "Discard pile" : "Exhausted",
                  cards: p === "discard" ? v.discard : v.exhaust,
                });
            }}
          />
        ) : run.screen === "end" ? (
          <EndScreen run={run} onNew={() => setFront("title")} onCard={(card) => open({ k: "card", card })} />
        ) : (
          <FloorScreen run={run} onOpen={(i) => apply(openNode(run, i))} onNext={() => setRun(nextFloor(run))} />
        )}
      </main>

      {run.screen !== "fight" && run.screen !== "end" && !dialogs.length && (
        <button className="deck-fab" onClick={() => open({ k: "deck" })}>
          Deck <b>{run.deck.length}</b>
        </button>
      )}

      {run.screen === "event" && run.event && (
        <EventPanel
          run={run}
          onTake={(i) => setRun(eventTake(run, i))}
          onRefresh={() => setRun(eventRefresh(run))}
          onPromote={(uid) => setRun(eventPromote(run, uid))}
          onBless={(i) => setRun(eventBless(run, i))}
          onUpgrade={(uid) => setRun(eventUpgrade(run, uid))}
          onRemove={(uid) => setRun(eventRemove(run, uid))}
          onCard={(card) => open({ k: "card", card })}
          onClose={() => setRun(closeEvent(run))}
        />
      )}

      {fightOver && (
        <FightOver fight={fight} reward={bossReward(run.floor)} onContinue={() => setRun(collectWin(run))} onLeave={() => setRun(leaveLostFight(run))} />
      )}

      {dialogs.map((d, i) => {
        if (d.k === "card") return <CardDetail key={i} card={d.card} onClose={closeTop} />;
        if (d.k === "unit") return <UnitDetail key={i} unit={d.unit} onClose={closeTop} />;
        if (d.k === "deck")
          return (
            <DeckDialog key={i} run={run} onCard={(card) => open({ k: "card", card })} onHero={(h) => open({ k: "gear", heroUid: h.uid })} onClose={closeTop} />
          );
        if (d.k === "gear")
          return (
            <GearDialog
              key={i}
              run={run}
              heroUid={d.heroUid}
              onWear={(g) => setRun(wearGear(run, g, d.heroUid))}
              onTakeOff={(g) => setRun(takeOffGear(run, g))}
              onClose={closeTop}
            />
          );
        if (d.k === "list")
          return <CardList key={i} title={d.title} cards={d.cards} note={d.note} onCard={(card) => open({ k: "card", card })} onClose={closeTop} />;
        return (
          <Menu
            key={i}
            run={run}
            speedLabel={speedLabel(speed)}
            onSpeed={cycleSpeed}
            music={music}
            onMusic={toggleMusic}
            onDebug={() => {
              setDebug(true);
              closeTop();
            }}
            onAbandonFight={
              fight && fight.status === "player"
                ? () => {
                    setAnim(null);
                    setDialogs([]);
                    setRun(leaveLostFight(run));
                  }
                : undefined
            }
            onNewRun={() => {
              setAnim(null);
              setDialogs([]);
              setDebug(false);
              setFront("select");
            }}
            onClose={closeTop}
          />
        );
      })}

      {debug && (
        <DebugPanel
          run={run}
          onGold={() => setRun(debugAddGold(run, 100))}
          onCard={(id, up) => setRun(debugAddCard(run, id, up))}
          onHp={(n) => setRun(debugSetHp(run, n))}
          onWin={() => apply(debugWin(run))}
          onJump={(f) => {
            setAnim(null);
            setRun(debugJump(run, f));
          }}
          onClose={() => setDebug(false)}
        />
      )}
    </div>
  );
}
