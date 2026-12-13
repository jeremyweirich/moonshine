import { useMemo, useState } from "react";
import { SPIRITS, type BeastKind } from "../data/beasts";
import type { Track } from "../data/music";
import { ALL_FILTER, CATEGORIES, RARITIES, librarySections, poolLabel, poolOptions, type LibraryFilter, type Slot, type Status } from "../game/library";
import type { CardInst, Category, Rarity } from "../game/types";
import { CardView } from "./CardView";
import { CardDetail } from "./Dialogs";
import { MusicBox } from "./MusicBox";

// The card library (reached from spirit select): every pool in the design, built cards and the slots still to design.
// A second tab is the music box.

const CATEGORY_LABEL: Record<Category, string> = {
  hero: "Hero",
  equipment: "Equipment",
  standard: "Action",
  nightmare: "Nightmare",
};
const RARITY_LABEL: Record<Rarity, string> = {
  starter: "Starter",
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
};
const STATUS_LABEL: Record<Status, string> = {
  all: "All",
  built: "Built",
  wip: "To design",
};
const spiritName = (s: BeastKind) => SPIRITS.find((x) => x.kind === s)!.name;

function Pick<T extends string>({
  label,
  value,
  options,
  name,
  onChange,
}: {
  label: string;
  value: T;
  options: T[];
  name: (v: T) => string;
  onChange: (v: T) => void;
}) {
  return (
    <label className="library-pick">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o} value={o}>
            {name(o)}
          </option>
        ))}
      </select>
    </label>
  );
}

function SlotView({ slot }: { slot: Slot }) {
  return (
    <div className={`card slot cat-${slot.category} rarity-${slot.rarity}`} aria-label={`To design: ${slot.rarity} ${CATEGORY_LABEL[slot.category]}`}>
      {slot.rarity !== "starter" && <div className="card-gem" />}
      <span className="slot-what">{CATEGORY_LABEL[slot.category]}</span>
      <span className="slot-rarity">{RARITY_LABEL[slot.rarity]}</span>
      <span className="slot-wip">to design</span>
    </div>
  );
}

export function CardLibrary({ onBack, playing, onPlay }: { onBack: () => void; playing: Track | null; onPlay: (t: Track | null) => void }) {
  const [tab, setTab] = useState<"cards" | "music">("cards");
  const [f, setF] = useState<LibraryFilter>(ALL_FILTER);
  const [open, setOpen] = useState<CardInst | null>(null);
  const sections = useMemo(() => librarySections(f), [f]);
  const set = (patch: Partial<LibraryFilter>) => setF((old) => ({ ...old, ...patch }));

  const pools = poolOptions(f.spirit);
  let built = 0;
  let wip = 0;
  for (const s of sections) for (const e of s.entries) "card" in e ? built++ : wip++;

  return (
    <div className="app library">
      <header className="library-head">
        <button onClick={onBack}>‹ Back</button>
        <h1>Card library</h1>
      </header>

      <div className="library-tabs" role="tablist">
        {(["cards", "music"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
            {t === "cards" ? "Cards" : "Music box"}
          </button>
        ))}
      </div>

      {tab === "music" ? (
        <MusicBox playing={playing} onPlay={onPlay} />
      ) : (
        <>
          <div className="library-filters">
            <Pick
              label="Spirit"
              value={f.spirit}
              options={["all", ...SPIRITS.map((s) => s.kind)]}
              name={(v) => (v === "all" ? "All" : spiritName(v))}
              // A pool that isn't one of the new spirit's goes back to All.
              onChange={(spirit) =>
                set({
                  spirit,
                  pool: f.pool === "all" || poolOptions(spirit).includes(f.pool) ? f.pool : "all",
                })
              }
            />
            <Pick
              label="Pool"
              value={f.pool}
              options={["all", ...pools]}
              name={(v) => (v === "all" ? "All" : poolLabel(v))}
              onChange={(pool) => set({ pool })}
            />
            <Pick
              label="Type"
              value={f.category}
              options={["all", ...CATEGORIES]}
              name={(v) => (v === "all" ? "All" : CATEGORY_LABEL[v])}
              onChange={(category) => set({ category })}
            />
            <Pick
              label="Rarity"
              value={f.rarity}
              options={["all", ...RARITIES]}
              name={(v) => (v === "all" ? "All" : RARITY_LABEL[v])}
              onChange={(rarity) => set({ rarity })}
            />
            <Pick label="Status" value={f.status} options={["all", "built", "wip"]} name={(v) => STATUS_LABEL[v]} onChange={(status) => set({ status })} />
          </div>

          <p className="library-count muted small">
            {built} built · {wip} to design
          </p>

          <main className="library-list">
            {sections.length === 0 && <p className="muted">Nothing matches.</p>}
            {sections.map((s) => (
              <section key={s.key} className="library-section">
                <h2>
                  {s.name}
                  <span className="library-built">{s.total === null ? `${s.built} cards` : `${s.built}/${s.total}`}</span>
                </h2>
                <p className="muted small">
                  {s.pool === "nightmare" ? "Every spirit · 2 Hesitation in every starter deck" : s.spirits.map(spiritName).join(", ")}
                  {s.pool !== "nightmare" && (s.live ? " · in game" : s.built ? " · not offered yet" : "")}
                </p>
                <div className="card-grid">
                  {s.entries.map((e, i) =>
                    "card" in e ? (
                      <CardView key={e.card.id} card={{ uid: i, id: e.card.id, up: false }} onClick={() => setOpen({ uid: i, id: e.card.id, up: false })} />
                    ) : (
                      <SlotView key={`slot${i}`} slot={e.slot} />
                    ),
                  )}
                </div>
              </section>
            ))}
          </main>
        </>
      )}

      {open && <CardDetail card={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
