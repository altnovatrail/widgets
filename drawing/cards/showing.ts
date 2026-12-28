// What the panel of cards shows beside the cards themselves, worked out with no DOM: what is
// chosen, the numbers on things and the things faded, every part with its label and what it shows
// of the state, the marks on parts — a
// lesson's, its next tap where the step shows the best path, the answer the tutor shows, the
// tutor's highlights and the keys' cursor — each round its part at a distance of its own, so that
// all show at once, the tags of the card chosen and of a card the tutor shows, the ticks and
// crosses of the answer in the table's cells, the counts of the circles' parts the answer writes,
// and the solver's lines a lesson's step asks.

import { canonicalKey } from "../../cores/key.js";
import type { Json } from "../../cores/kind.js";
import {
  type Broken,
  brokenBy,
  filledOf,
  knownCounts,
  missedOf,
  missOf,
  partsOf,
  wayOf,
} from "../../kinds/cards/circles.js";
import { type Answer, fits } from "../../kinds/cards/goal.js";
import {
  counter,
  laid,
  lying,
  type Move,
  type Scene,
  type State,
  shows,
  type Tried,
  tried,
} from "../../kinds/cards/kind.js";
import { cellId, type Part, parts } from "../../kinds/cards/parts.js";
import {
  type CircleId,
  type Circles,
  type Counts,
  circleIds,
  type Domino,
  type Half,
  missId,
  numberId,
  type RegionId,
  regionIn,
  regionsOf,
  totalId,
} from "../../kinds/cards/scene.js";
import { turn } from "../../kinds/cards/tiles.js";
import type { Answers, Lesson } from "../../shell/widget.js";
import type { Box, Point } from "../frame.js";
import { allMarks, barLines, type Mark } from "../solver.js";
import { targets } from "./gesture.js";
import {
  examples,
  type Layout,
  partBoxes,
  partOutlines,
  ROOM,
  type Text,
  tableCards,
} from "./layout.js";
import { type Device, describe, reckon } from "./picture.js";
import { type Language, text, type Words } from "./text.js";
import { THING_SIZES } from "./things.js";
import { THREE_SIZES } from "./three.js";

/**
 * What a state holds chosen of what a tap chooses, each once, and the option whose count it has
 * laid, which shows as chosen as well, since a second tap on it takes the count back.
 */
export function chosenOf(scene: Scene, state: State): ReadonlySet<string> {
  const held = Array.isArray(state.chosen) ? state.chosen : [];
  const count = counter(scene, state)?.id;
  const trial = tried(scene, state)?.card;
  return new Set([
    ...scene.choosable.filter((id) => held.includes(id)),
    ...(count === undefined ? [] : [count]),
    ...scene.options.filter((o) => trial !== undefined && o.try === trial).map((o) => o.id),
  ]);
}

/** The counts outside the circles a state has written, by their parts' IDs. */
export function missesOf(scene: Scene, state: State): ReadonlyMap<string, number> {
  const circles = scene.circles;
  return new Map(
    circles === null
      ? []
      : missedOf(circles, state.missed).map(
          (at) => [missId(circleIds.indexOf(at)), missOf(circles, at)] as const,
        ),
  );
}

/** What a state shows of the tiles: each tile's halves, the tile laid or tried in each gap. */
export interface TilesShown {
  /** The halves each tile shows, by its card's ID: a gap shows the tile laid or tried in it. */
  readonly halves: ReadonlyMap<string, readonly [Half, Half]>;
  /** The box's tile laid in each gap, by the gap's ID. */
  readonly laid: ReadonlyMap<string, string>;
  /** The tiles of the box laid in a gap, faded in their places. */
  readonly faded: ReadonlySet<string>;
  /** The tile tried in the gap, faded there, and the joints it rings; none where none is. */
  readonly tried: Tried | null;
}

/** What a state shows of the tiles of a scene. */
export function tilesShown(scene: Scene, state: State): TilesShown {
  const show = shows(scene, state);
  const halves = new Map(
    scene.groups.flatMap((g) =>
      g.cards.filter((c) => c.tile !== null).map((c) => [c.id, show(c)] as const),
    ),
  );
  const laid = new Map([...lying(scene, state)].map(([gap, lies]) => [gap, lies.card] as const));
  return { halves, laid, faded: new Set(laid.values()), tried: tried(scene, state) };
}

/**
 * The numbers a state writes on the cards, 1 on the first, by the cards' IDs — a count laid's, or
 * the cards chosen in the scene's order where the taps number —, and the cards a count of kinds
 * fades.
 */
export function numbersOf(
  scene: Scene,
  state: State,
): { readonly numbers: ReadonlyMap<string, number>; readonly faded: ReadonlySet<string> } {
  const shown = laid(scene, state);
  return {
    numbers: new Map(shown.numbered.map((id, i) => [id, i + 1] as const)),
    faded: new Set(shown.faded),
  };
}

/**
 * A thing's number in its card's top right corner, inside it: the words on a pill as high as the
 * type and as wide as the digits, so that it reads over the picture.
 */
export function numberBadge(
  card: Box,
  n: number,
  on: Device,
): { readonly box: Box; readonly text: Text } {
  const size = THING_SIZES[on].number;
  const height = Math.round(size * 1.25);
  const words = String(n);
  const width = Math.max(height, Math.ceil(reckon(words) * size + 4));
  const x = card.x + card.width - width;
  return {
    box: { x, y: card.y, width, height },
    text: {
      look: "number",
      text: words,
      x: x + width / 2,
      y: card.y + height / 2,
      size,
      anchor: "middle",
    },
  };
}

/**
 * The number the tutor's answer writes on a card, laid over the number the state writes there:
 * as wide as the wider of the two, so none of the state's pill shows beside it.
 */
export function answerBadge(
  card: Box,
  n: number,
  under: number | undefined,
  on: Device,
): { readonly box: Box; readonly text: Text } {
  const own = numberBadge(card, n, on);
  const below = under === undefined ? undefined : numberBadge(card, under, on);
  if (below === undefined || below.box.width <= own.box.width) return own;
  return {
    box: below.box,
    text: { ...own.text, x: below.box.x + below.box.width / 2 },
  };
}

/** A part as the panel reports it, in the widget's stage pixels. */
export interface PanelPart {
  readonly id: string;
  readonly label: string;
  readonly look: string;
  readonly box: Box;
  /** Where its box covers room no part shows, its shape within the box. */
  readonly outline?: readonly (readonly Point[])[];
}

/** A part of the circles by the labels of those it lies in and of those it does not. */
function regionName(at: RegionId, labels: readonly string[], said: Words): string {
  if (labels.length === 2 && regionsOf(2, true).includes(at)) {
    return said.region(at as "in-1", labels[0] ?? "", labels[1] ?? "");
  }
  return said.regionOfThree(
    labels.filter((_, i) => regionIn[at][i]),
    labels.filter((_, i) => !regionIn[at][i]),
  );
}

/**
 * Every part of the scene in its order, with its label and its box: a card and an option show
 * whether it is chosen, numbered or faded, the gap chosen for a tile as chosen and a gap a tile is
 * tried in as tried; a tile and its halves say the dots they show; a joint a tried tile breaks
 * shows it; a part of the circles or a circle's total the number filled in it, the count outside a
 * circle the number written, a part supposed its
 * count, and a circle or a total of parts a supposition breaks what its parts hold; every other
 * part nothing of the state.
 */
export function panelParts(
  scene: Scene,
  state: State,
  l: Layout,
  lang: Language,
  gap?: string,
): readonly PanelPart[] {
  const said = text(lang);
  const boxes = partBoxes(l);
  const chosen = chosenOf(scene, state);
  const { numbers, faded } = numbersOf(scene, state);
  const tiles = tilesShown(scene, state);
  const filled = new Map<string, number>([
    ...filledOf(scene.circles, state.filled),
    ...missesOf(scene, state),
  ]);
  const way = wayOf(scene.circles, state.supposed);
  const broken = new Map<string, Broken>(brokenBy(scene, way).map((b) => [b.id, b]));
  const look = (id: string) => {
    const n = numbers.get(id);
    const supposed = way?.[id as RegionId];
    const off = broken.get(id);
    const written = filled.get(id);
    return [
      written === undefined ? "" : said.shows(null, written),
      supposed === undefined ? "" : said.supposed(supposed),
      off === undefined ? "" : said.holds(off.holds, off.total),
      chosen.has(id) || id === gap ? said.chosen : "",
      n === undefined ? "" : said.number(n),
      faded.has(id) || tiles.faded.has(id) ? said.faded : "",
      tiles.tried?.gap === id ? said.tried : "",
      tiles.tried?.rings.includes(id) === true ? said.breaks : "",
    ]
      .filter((w) => w !== "")
      .join(", ");
  };
  const tileLabel = (id: string): string | undefined => {
    const halves = tiles.halves.get(id);
    if (halves === undefined) return undefined;
    const lies = tiles.laid.get(id) ?? (tiles.tried?.gap === id ? tiles.tried.card : undefined);
    return said.tile(lies === undefined ? id : `${id}, ${lies}`, halves);
  };
  const cards = new Map(scene.groups.flatMap((g) => g.cards.map((c) => [c.id, c] as const)));
  const columns = new Map((scene.table?.columns ?? []).map((c) => [c.id, c.label] as const));
  const sets = scene.circles?.sets ?? [];
  const slots = new Set(scene.circles?.fill?.at ?? []);
  const label = (part: Part): string => {
    switch (part.of) {
      case "group":
        return scene.groups.find((g) => g.id === part.group)?.label ?? part.id;
      case "card": {
        const card = cards.get(part.card);
        return card === undefined ? part.id : (tileLabel(card.id) ?? describe(scene, card));
      }
      case "option":
        return scene.options.find((o) => o.id === part.id)?.label ?? part.id;
      case "row":
        return said.row(part.card);
      case "column":
        return columns.get(part.column) ?? part.column;
      case "cell":
        return said.cell(part.card, columns.get(part.column) ?? part.column);
      case "half": {
        const half = tiles.halves.get(part.card)?.[part.half - 1];
        return half === undefined ? part.id : said.half(half);
      }
      case "join":
        return said.joint(part.cards[0], part.cards[1]);
      case "circle": {
        const set = sets[part.circle - 1];
        if (set === undefined) return part.id;
        // A circle with no total written and no slot, or a slot filled, says its label alone: the
        // number filled is its look.
        if ((set.total === null && !slots.has(part.id)) || filled.has(part.id)) return set.label;
        return `${set.label}: ${said.shows(set.total, undefined)}`;
      }
      case "region": {
        const name = regionName(
          part.region,
          sets.map((set) => set.label),
          said,
        );
        const n = scene.circles?.regions.get(part.region);
        const shows = filled.has(part.region)
          ? undefined
          : (n ?? (slots.has(part.region) ? null : undefined));
        return shows === undefined ? name : `${name}: ${said.shows(shows, undefined)}`;
      }
      case "miss": {
        const name = `${sets[part.circle - 1]?.label ?? part.id}, ${scene.circles?.miss ?? ""}`;
        return filled.has(part.id) ? name : `${name}: ${said.asked}`;
      }
      case "total": {
        const total = scene.circles?.totals[part.total];
        return total === undefined
          ? part.id
          : `${total.label}: ${said.shows(total.total, undefined)}`;
      }
      case "numbers":
        return said.numbers;
      case "number":
        return String(part.number);
    }
  };
  const outlines = partOutlines(l);
  return parts(scene).flatMap((part) => {
    const box = boxes.get(part.id);
    if (box === undefined) return [];
    const outline = outlines.get(part.id);
    const laid = { id: part.id, label: label(part), look: look(part.id), box };
    return [outline === undefined ? laid : { ...laid, outline }];
  });
}

/**
 * The parts a tap acts on: the card or the option it chooses, the gap and the tile of the box a
 * tile is laid by, the gap whose tile it turns, the option that tries a tile, the slot of the
 * circles and the number of their box it is filled with, the count outside a circle it writes.
 */
export const tapped =
  (scene: Scene) =>
  (stage: { readonly move: Move }): readonly string[] => {
    const move = stage.move as
      | {
          readonly choose?: unknown;
          readonly count?: unknown;
          readonly place?: { readonly at?: unknown; readonly card?: unknown };
          readonly turn?: { readonly at?: unknown };
          readonly try?: { readonly card?: unknown };
          readonly fill?: { readonly at?: unknown; readonly number?: unknown };
          readonly miss?: unknown;
        }
      | undefined;
    if (typeof move?.choose === "string") return [move.choose];
    if (typeof move?.miss === "string") {
      const i = circleIds.indexOf(move.miss as CircleId);
      return i === -1 ? [] : [missId(i)];
    }
    if (move?.fill !== undefined) {
      const n = move.fill.number;
      return [
        ...(typeof move.fill.at === "string" ? [move.fill.at] : []),
        ...(typeof n === "number" ? [numberId(n)] : []),
      ];
    }
    const ids = (...values: unknown[]) => values.filter((v): v is string => typeof v === "string");
    if (move?.place !== undefined) return ids(move.place.at, move.place.card);
    if (move?.turn !== undefined) return ids(move.turn.at);
    if (move?.try !== undefined) {
      return scene.options.filter((o) => o.try === move.try?.card).map((o) => o.id);
    }
    if (move?.count === undefined) return [];
    let key: string;
    try {
      key = canonicalKey(move.count as Parameters<typeof canonicalKey>[0]);
    } catch {
      return [];
    }
    const option = scene.counters.find((c) => c.key === key);
    return option === undefined ? [] : [option.id];
  };

/**
 * Every mark on the panel, in the order it lays them: the lesson's parts, its next tap where the
 * step shows the best path, the cards of the answer the tutor shows, the tutor's highlights and the
 * keys' cursor.
 */
export function panelMarks(
  scene: Scene,
  lesson: Lesson<State, Move> | undefined,
  answer: readonly string[],
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  const on = tapped(scene);
  return [
    ...allMarks(on, lesson, undefined, [], undefined),
    ...answer.map((id) => ({ id, kind: "answer" })),
    ...allMarks(on, undefined, undefined, highlights, cursor),
  ];
}

/**
 * What the tutor's showing of the answer lays: the parts it rings, the numbers it writes on the
 * cards a count counts, each cell's sign, the tile it lays in a gap and the dots it writes on a
 * hidden half.
 */
export interface AnswerShown {
  /**
   * The parts ringed, by their IDs: the cards that meet the goal, as the scene's key gives them, or
   * on a goal of counts and of a hidden half's dots the option that names its answer, none where no
   * option does.
   */
  readonly parts: readonly string[];
  /** The number written on each card a goal of counts counts, by the card's ID, in the scene's order. */
  readonly numbers: readonly { readonly id: string; readonly n: number }[];
  /** Each cell of the table, by its part's ID, and whether its card meets its column's condition. */
  readonly cells: readonly { readonly id: string; readonly fits: boolean }[];
  /** The tile that fills the gap, laid there the right way round; none on any other goal. */
  readonly laid?: { readonly gap: string; readonly card: string; readonly turned: boolean };
  /** The dots written on each hidden half, by the half's part: a "?" or every cloud. */
  readonly dots?: readonly { readonly half: string; readonly dots: number }[];
  /**
   * The count of each part of the circles, each circle's total and each total of parts the scene
   * does not tell and the answer finds, by the part's ID, and the total of the box round them as
   * `outside`; or, on a goal of those outside some circles, how many are outside each.
   */
  readonly regions?: readonly { readonly id: string; readonly n: number }[];
}

/** The kind's own showings, which its handles ask the panel for. */
export interface Showings {
  /**
   * Shows the answer read off the scene, as the tutor's showing, never as the state: it stays
   * until clear, the next reply, or another scene.
   */
  answer(shown: AnswerShown): void;
}

/**
 * The answer read off the scene, the cards that meet the goal — on a goal of counts, the cards it
 * counts numbered and the option of its answer; on a goal of parts of the circles, the counts it
 * finds, of those outside some circles how many are outside each, and the option of its answer —
 * and a tick or a cross for each cell of the table by its column's sign; none where the scene has
 * no goal.
 */
export function answerShown(scene: Scene): AnswerShown | null {
  const found = scene.answer;
  if (found === null) return null;
  const columns = scene.table?.columns ?? [];
  const cells = tableCards(scene).flatMap((card) =>
    columns.map((column) => ({ id: cellId(card.id, column.id), fits: fits(card, column.literal) })),
  );
  const goal = scene.goal;
  if (goal !== null && "domino" in goal) return { ...tilesAnswer(goal.domino, found), cells };
  if (goal !== null && "regions" in goal) {
    return {
      parts: found.option === null ? [] : [found.option],
      numbers: [],
      cells,
      regions:
        goal.bound === null
          ? regionsFound(scene, found.witness)
          : boundFound(scene, goal.regions, found.value),
    };
  }
  if (goal !== null && "misses" in goal) {
    const circles = scene.circles as Circles;
    return {
      parts: found.option === null ? [] : [found.option],
      numbers: [],
      cells,
      regions: goal.misses.map((at) => ({
        id: missId(circleIds.indexOf(at)),
        n: missOf(circles, at),
      })),
    };
  }
  if (goal === null || !("counts" in goal)) return { parts: found.parts, numbers: [], cells };
  return {
    parts: found.option === null ? [] : [found.option],
    numbers: countedNumbers(scene, goal.counts, found.witness),
    cells,
  };
}

/**
 * The count a bound finds, written in its one part where the goal asks one the scene does not
 * tell: the least or the most is no count of the other parts, whose ways to reach it differ.
 */
function boundFound(
  scene: Scene,
  regions: readonly string[],
  value: number | null,
): readonly { readonly id: string; readonly n: number }[] {
  const [at] = regions;
  if (regions.length !== 1 || at === undefined || value === null) return [];
  return knownCounts(scene).get(at as never) === null ? [{ id: at, n: value }] : [];
}

/**
 * The counts an answer of a goal of parts finds, read off its witness: each part's the scene does
 * not tell, each circle's total not written where the witness tells every part inside it, each
 * total of parts asked where it tells every part it adds, and the box's total asked where it tells
 * every part. None where the givens leave the count open.
 */
export function regionsFound(
  scene: Scene,
  witness: { readonly [member: string]: Json },
): readonly { readonly id: string; readonly n: number }[] {
  const circles = scene.circles;
  const found = isObject(witness.regions) ? witness.regions : {};
  if (circles === null) return [];
  const known = knownCounts(scene);
  const parts = partsOf(circles);
  const count = (at: string): number | null => {
    const n = found[at];
    return typeof n === "number" ? n : null;
  };
  const shown = parts.flatMap((at) => {
    const n = count(at);
    return known.get(at) === null && n !== null ? [{ id: at, n }] : [];
  });
  const sumOf = (id: string, of: readonly RegionId[]) => {
    const inside = of.map((at) => known.get(at) ?? count(at));
    if (inside.some((n) => n === null)) return [];
    return [{ id, n: inside.reduce<number>((a, n) => a + (n as number), 0) }];
  };
  const totals = [
    ...circles.sets.flatMap((set, i) =>
      typeof set.total === "number"
        ? []
        : sumOf(
            circleIds[i] as string,
            parts.filter((at) => regionIn[at][i]),
          ),
    ),
    ...circles.totals.flatMap((t, i) => (t.total === "?" ? sumOf(totalId(i), t.regions) : [])),
  ];
  const all = parts.map((at) => known.get(at) ?? count(at));
  const whole =
    circles.outside?.total === "?" && all.every((n) => n !== null)
      ? [{ id: "outside", n: all.reduce<number>((a, n) => a + (n as number), 0) }]
      : [];
  return [...whole, ...totals, ...shown];
}

/**
 * The answer of a goal of tiles, read off its witness: the tiles that meet it ringed; for the gap,
 * the first of them in the range's order laid there the way round it fills it; for a hidden half,
 * the dots it hides written on it — on every cloud alike — and the option of the number ringed in
 * place of the tiles, none where no option names it.
 */
export function tilesAnswer(domino: Domino, found: Answer): AnswerShown {
  const w = found.witness;
  if (domino.form === "fits") {
    const rows = Array.isArray(w.rows) ? w.rows : [];
    const row = rows.find(
      (r): r is { readonly card: string; readonly fits: true; readonly turned?: boolean } =>
        isObject(r) && r.fits === true && typeof r.card === "string",
    );
    const laid =
      row === undefined || typeof w.gap !== "string"
        ? {}
        : { laid: { gap: w.gap, card: row.card, turned: row.turned === true } };
    return { parts: found.parts, numbers: [], cells: [], ...laid };
  }
  if (domino.form === "half" || domino.form === "cloud") {
    const n = typeof w.dots === "number" ? w.dots : 0;
    const halves = domino.form === "half" ? [w.half] : Array.isArray(w.clouds) ? w.clouds : [];
    return {
      parts: found.option === null ? [] : [found.option],
      numbers: [],
      cells: [],
      dots: halves.filter((h) => typeof h === "string").map((half) => ({ half, dots: n })),
    };
  }
  return { parts: found.parts, numbers: [], cells: [] };
}

const isObject = (value: unknown): value is { readonly [member: string]: unknown } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Where a showing of tiles lays its tile and its dots, in stage pixels. */
export interface TilesAnswerLaid {
  /** The tile in the gap's box, its halves as it lies there; none where the showing lays none. */
  readonly tile: {
    readonly box: Box;
    readonly halves: readonly [Box, Box];
    readonly shows: readonly [Half, Half];
  } | null;
  /** Each hidden half's square and the dots written on it. */
  readonly halves: readonly { readonly box: Box; readonly dots: number }[];
}

/**
 * Where the answer of a goal of tiles lies on the panel: the tile that fills the gap in the gap's
 * own box, so no part moves, its halves turned where it fills the gap turned; the dots of a hidden
 * half in that half's square.
 */
export function tilesAnswerLaid(
  scene: Scene,
  l: Layout,
  shown: AnswerShown | undefined,
): TilesAnswerLaid {
  const at = shown?.laid;
  const gap = l.cards.find((c) => c.id === at?.gap)?.tile ?? null;
  const card = scene.groups.flatMap((g) => g.cards).find((c) => c.id === at?.card);
  const tile =
    at === undefined || gap === null || card?.tile == null
      ? null
      : { box: gap.box, halves: gap.halves, shows: turn(card.tile, at.turned) };
  const boxes = partBoxes(l);
  const halves = (shown?.dots ?? []).flatMap(({ half, dots }) => {
    const box = boxes.get(half);
    return box === undefined ? [] : [{ box, dots }];
  });
  return { tile, halves };
}

/**
 * The numbers a showing writes on the cards a goal of counts counts, the witness's cards in the
 * scene's order: one by one, so the last is the count; by the number each kind gives, so the last
 * is the sum; or afresh in each group or each kind a goal of the most or the fewest compares, so
 * each one's last number is its count.
 */
export function countedNumbers(
  scene: Scene,
  counts: Counts,
  witness: { readonly [member: string]: Json },
): readonly { readonly id: string; readonly n: number }[] {
  const ids = Array.isArray(witness.cards)
    ? witness.cards.filter((id): id is string => typeof id === "string")
    : [];
  const each = Array.isArray(witness.each) ? witness.each : [];
  const cards = new Map(
    scene.groups.flatMap((g) => g.cards.map((c) => [c.id, { group: g.id, card: c }] as const)),
  );
  const tally = new Map<string, number>();
  let sum = 0;
  return ids.map((id, i) => {
    const at = cards.get(id);
    if (counts.form === "parts") {
      const n = each[i];
      sum += typeof n === "number" ? n : 0;
      return { id, n: sum };
    }
    if (counts.form === "count" || counts.form === "kinds") return { id, n: i + 1 };
    const by =
      counts.form === "most" || counts.form === "fewest"
        ? (at?.card.signs.get(counts.sign) ?? "")
        : (at?.group ?? "");
    const n = (tally.get(by) ?? 0) + 1;
    tally.set(by, n);
    return { id, n };
  });
}

/** A tick or a cross in a cell, as a path of strokes about the cell's middle. */
export function cellMark(box: Box, fit: boolean): { readonly look: string; readonly d: string } {
  const s = Math.min(box.width, box.height) * 0.28;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const p = (dx: number, dy: number) => `${x + dx * s} ${y + dy * s}`;
  return fit
    ? { look: "tick", d: `M ${p(-1, 0)} L ${p(-0.3, 0.7)} L ${p(1, -0.7)}` }
    : {
        look: "cross",
        d: `M ${p(-0.7, -0.7)} L ${p(0.7, 0.7)} M ${p(0.7, -0.7)} L ${p(-0.7, 0.7)}`,
      };
}

/**
 * The cards that take the tag «Hint»: each the tutor highlights, but one chosen, which keeps
 * its own tag, the small cards of a band of examples, the things in a holder and the tiles, which a
 * tag would cover with their neighbours and their heading. A group, an option and the table's parts
 * take the dashed mark alone, as the lesson's mockup draws them.
 */
export function hintTagged(
  scene: Scene,
  l: Layout,
  highlights: readonly string[],
  chosen: ReadonlySet<string>,
): readonly string[] {
  const band = examples(scene);
  return l.cards
    .filter(
      (card) =>
        highlights.includes(card.id) &&
        !chosen.has(card.id) &&
        !band.has(card.group) &&
        !card.thing &&
        card.tile === null,
    )
    .map((card) => card.id);
}

/**
 * The tag «Hint» of a card: the chosen card's, lowered so that it rises above the card no more
 * than the room every line of cards keeps above it, where a heading may stand.
 */
export function hintTag(
  card: Box,
  words: string,
  on: Device,
  panel: number,
): { readonly box: Box; readonly text: Text } {
  return chosenTag(card, words, on, panel, ROOM[on].line);
}

/**
 * The tag of a card, chosen or shown: a pill centred on the card's top edge, its words in it, moved
 * in from an edge of the panel where it would pass it, as a tag wider than a phone's card may, and
 * centred on a panel narrower than itself; lowered where it would rise above the card more than
 * the room given.
 */
export function chosenTag(
  card: Box,
  words: string,
  on: Device,
  panel: number,
  rise = Number.POSITIVE_INFINITY,
): { readonly box: Box; readonly text: Text } {
  const size = on === "phone" ? 10 : 11.5;
  const height = on === "phone" ? 18 : 20;
  const width = reckon(words) * size + 16;
  const middle = card.x + card.width / 2;
  const x = width >= panel ? panel / 2 : Math.min(Math.max(middle, width / 2), panel - width / 2);
  const y = card.y + Math.max(0, height / 2 - rise);
  return {
    box: { x: x - width / 2, y: y - height / 2, width, height },
    text: { look: "tag", text: words, x, y, size, anchor: "middle" },
  };
}

/**
 * How far out from its part each kind of mark is drawn, so that every one shows at once: the
 * answer within its card, inside the ring of the card chosen, which hugs the card's face; on a
 * tile, whose dots come within a fifth of a half of its edge, nearer that edge, clear of the dots,
 * so it stays off the cursor, the neighbours and the ID under a tile; on the least card, whose
 * number fills it, along its edge.
 */
const OUT: Readonly<Record<string, number>> = {
  answer: -4,
  ring: 1.5,
  "tile-answer": -2.5,
  "least-answer": -0.5,
  cursor: 3,
  highlight: 6,
  lesson: 9,
  hint: 12,
};

/** The side of the least card, a number in a part of three circles on a phone. */
const LEAST_CARD = THREE_SIZES.phone.item;

/**
 * The rectangle a mark is drawn on, round its part's box, with its corners' radius: a card's or a
 * pill's, 14, or a thing's or a tile's smaller one, grown by the distance — the answer's on a
 * tile, its half or its joint, a tile's own.
 */
export function markBox(
  box: Box,
  kind: string,
  corner = 14,
  tile = false,
): Box & { readonly r: number } {
  const within = tile ? "tile-answer" : box.width <= LEAST_CARD ? "least-answer" : "answer";
  const out = OUT[kind === "answer" ? within : kind] ?? 6;
  return {
    x: box.x - out,
    y: box.y - out,
    width: box.width + 2 * out,
    height: box.height + 2 * out,
    r: Math.max(0, corner + out),
  };
}

/**
 * What the panel says of the solver where a lesson's step asks: the taps left to the answer and
 * the choices by taps, a tap that lays a count among them. A scene only for the pen says nothing,
 * since no tap leads to its answer.
 */
export function panelLines(
  scene: Scene,
  lesson: Lesson<State, Move> | undefined,
  here: (layers: Answers<State, Move>["layers"]) => number,
  lang: Language,
): readonly string[] {
  const solver = targets(scene).length > 0 ? lesson?.solver : undefined;
  return barLines(text(lang), solver, undefined, here);
}
