// What a state of games on places lays on the panel, worked out with no DOM over its layout: the
// line of the turn or of two partners; the squares, each covered one in the colour of who covered
// it, those nobody may cover dimmed in dashes unless the step hides them; the two partners ringed
// and joined, in red where they touch; the opponent's button; the line of colours; every part with
// what it shows; the marks of a showing; and what a tap acts on. At a moment of a motion the last
// cover begun grows in its square, and those after it are not made yet.
import type { Turn } from "../../kinds/games/game.js";
import { ANSWER, TURN } from "../../kinds/games/parts.js";
import {
  barred,
  beside,
  bys,
  type Cover,
  countOf,
  coversOf,
  firstOf,
  free,
  partnerOf,
} from "../../kinds/games/places.js";
import {
  type PlacesMove,
  type PlacesState,
  placesCovers,
  positionIn,
  type Standing,
  standingOf,
} from "../../kinds/games/placesKind.js";
import { OUT, placesParts, squarePart } from "../../kinds/games/placesParts.js";
import type { PlacesScene } from "../../kinds/games/placesScene.js";
import type { Trail } from "../../shell/widget.js";
import { reckoned } from "../cells/alonePicture.js";
import type { Box, Point } from "../frame.js";
import { bar, type Drawn, path, rect, words } from "../line/shapes.js";
import type { Aimed, StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import { SIZES } from "./layout.js";
import { type Motion, TAKE_MS } from "./motion.js";
import { PLACES, type PlacesLayout } from "./placesLayout.js";
import { coverSaid, nowSaid, pairSaid, placesWords, squareSaid } from "./placesText.js";
import type { Showing } from "./showings.js";
import type { Item, Over, Roomed } from "./shown.js";
import { answerSaid, type Language, said } from "./text.js";

export interface PlacesSeen {
  readonly scene: PlacesScene;
  readonly state: PlacesState;
  readonly trail?: Trail<PlacesState, PlacesMove> | undefined;
}

const roomed = (look: string, box: Box, size: number, text: string): Roomed => ({
  roomed: words(look, box.x + box.width / 2, box.y + box.height / 2, size, text),
  room: box.width,
});

const middle = ({ x, y, width, height }: Box): Point => ({ x: x + width / 2, y: y + height / 2 });
const boxOf = (l: PlacesLayout, n: number): Box => l.squares[n - 1] as Box;

/** The last covers made, a move's together: of the trail, or those before the scene begins. */
export function lastCovers({ scene, state, trail }: PlacesSeen): readonly Cover[] {
  const moves = trail?.moves ?? [];
  for (let i = moves.length - 1; i >= 0; i--) {
    const before = moves[i - 1]?.state ?? trail?.from ?? {};
    const covers = placesCovers(scene, before, (moves[i] as { move: PlacesMove }).move);
    if (covers.length > 0) return covers;
  }
  const { covered } = positionIn(standingOf(scene, state));
  const first = coversOf(scene.ground);
  return covered.length === firstOf(scene.ground).covered.length ? first.slice(-1) : [];
}

/** The motion to a view: the covers of its last move, where the view before had not made it. */
export function placesMotion(before: PlacesSeen, after: PlacesSeen): Motion | undefined {
  const moves = after.trail?.moves ?? [];
  const last = moves.at(-1);
  if (last === undefined || "partner" in last.move) return undefined;
  const same = before.trail?.moves[moves.length - 1];
  if (JSON.stringify(same) === JSON.stringify(last)) return undefined;
  const takes = lastCovers(after).length;
  return takes === 0 ? undefined : { takes, ms: takes * TAKE_MS };
}

/** What stands at a moment: the covers not begun taken back, the last begun, and how far it is. */
interface Now extends Standing {
  readonly last: Cover | undefined;
  readonly part: number;
}

function nowOf(seen: PlacesSeen, { moment }: Over): Now {
  const state = standingOf(seen.scene, seen.state);
  const covers = lastCovers(seen);
  if (moment === undefined) return { ...state, last: covers.at(-1), part: 1 };
  const begun = covers.length - moment.back;
  const later = covers.slice(begun).map(({ square }) => square);
  const last = covers[begun - 1];
  const without = (squares: readonly number[]) => squares.filter((n) => !later.includes(n));
  // While a cover is still to come, its maker is the one to move.
  const turn: Turn = covers[begun]?.who ?? state.turn;
  return {
    ...state,
    child: without(state.child),
    other: without(state.other),
    turn,
    last,
    part: moment.part,
  };
}

/** The line over the squares: two squares lit, how the game ended, or the last cover and whose turn it is. */
function lineSaid({ scene }: PlacesSeen, now: Now, lang: Language): string {
  const { goal, ground } = scene;
  const { places } = ground;
  const [of, to] = now.pair;
  if (of !== undefined && to !== undefined) {
    // Where the partner is the question, a name for a right pair alone would answer it.
    const byRule = goal?.asks !== "partner" && bys.some((by) => partnerOf(places, of, by) === to);
    return pairSaid([of, to], beside(places, of, to), byRule, lang);
  }
  const w = placesWords(lang);
  const covered = now.last === undefined ? [] : [coverSaid(now.last, lang)];
  if (!scene.plays.has("cover")) return covered[0] ?? w.unlit;
  if (free(places, positionIn(now).covered).length === 0) {
    return now.turn === "other" ? w.won : w.lost;
  }
  return [...covered, nowSaid(now.turn, lang)].join(" ");
}

/** A box about the middle of another, a part of its size. */
const grown = (box: Box, part: number): Box => {
  const { x, y } = middle(box);
  const [width, height] = [box.width * part, box.height * part];
  return { x: x - width / 2, y: y - height / 2, width, height };
};

const face = (look: string, { x, y, width, height }: Box, r: number): Drawn =>
  rect(look, x, y, width, height, r);

/** The size of a square's number: less in a narrow one, so that two digits keep clear of its sides. */
const numberOf = (l: PlacesLayout): number =>
  Math.min(PLACES[l.device].number, Math.floor((l.squares[0] as Box).width * 0.56));

/** The corners of a square: round in a ring, where each stands alone. */
const corner = ({ ring }: PlacesLayout): number => (ring === null ? 0 : 8);

function squareItems(seen: PlacesSeen, l: PlacesLayout, now: Now, hidden: boolean): Item[] {
  const { covered } = positionIn(now);
  const out = new Set(hidden ? [] : barred(seen.scene.ground.places, covered));
  const r = corner(l);
  const items: Item[] = [];
  const faces: Item[] = [];
  l.squares.forEach((box, i) => {
    const n = i + 1;
    const who = now.child.includes(n) ? "child" : now.other.includes(n) ? "other" : undefined;
    const part = now.last?.square === n ? now.part : 1;
    items.push(face(who === undefined && out.has(n) ? "square out" : "square", box, r));
    if (who !== undefined) items.push(face(`square ${who}`, grown(box, part), r));
    const look = who !== undefined && part > 0.5 ? " on" : out.has(n) ? " out" : "";
    faces.push(roomed(`square-face${look}`, box, numberOf(l), String(n)));
  });
  return [...items, ...pairItems(seen, l, now), ...faces];
}

/** The stretches of a stroke between two points that keep clear of every square's number. */
function clearOf(
  from: Point,
  to: Point,
  middles: readonly Point[],
  room: number,
): [Point, Point][] {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = Math.hypot(dx, dy) || 1;
  const at = (t: number): Point => ({
    x: from.x + (dx * t) / length,
    y: from.y + (dy * t) / length,
  });
  const cuts = middles
    .flatMap((p): [number, number][] => {
      const along = ((p.x - from.x) * dx + (p.y - from.y) * dy) / length;
      const off = Math.abs((p.x - from.x) * dy - (p.y - from.y) * dx) / length;
      if (off >= room) return [];
      const half = Math.sqrt(room * room - off * off);
      return [[along - half, along + half]];
    })
    .sort(([a], [b]) => a - b);
  const found: [Point, Point][] = [];
  let start = 0;
  for (const [a, b] of [...cuts, [length, length] as const]) {
    const end = Math.min(a, length);
    if (end - start > 1) found.push([at(start), at(end)]);
    start = Math.max(start, b);
  }
  return found;
}

/**
 * The two partners: each ringed, and a stroke between them, an arc under a row, all on an edge of
 * the panel's own colour, which parts them from the colour of a covered square.
 */
function pairItems({ scene }: PlacesSeen, l: PlacesLayout, now: Now): Item[] {
  const [of, to] = now.pair;
  if (of === undefined || to === undefined) return [];
  const look = beside(scene.ground.places, of, to) ? " touch" : "";
  const [a, b] = [boxOf(l, Math.min(of, to)), boxOf(l, Math.max(of, to))];
  const inset = 2.5;
  const rings = ["pair edge", `pair${look}`].flatMap((name) =>
    [a, b].map((box) =>
      face(
        name,
        {
          x: box.x + inset,
          y: box.y + inset,
          width: box.width - 2 * inset,
          height: box.height - 2 * inset,
        },
        Math.max(4, corner(l) - inset),
      ),
    ),
  );
  const [from, end] = [middle(a), middle(b)];
  if (l.arc > 0) {
    const foot = a.y + a.height + 1;
    const deep = foot + 2 * (l.arc - 4);
    const d = `M${from.x} ${foot} Q${(from.x + end.x) / 2} ${deep} ${end.x} ${foot}`;
    return [...rings, path(`link${look}`, d)];
  }
  const room = numberOf(l) * 0.8;
  const kept = clearOf(from, end, l.squares.map(middle), room);
  const strokes = (
    [
      ["stroke edge", 7],
      [`stroke${look}`, 3],
    ] as const
  ).flatMap(([name, wide]) => kept.map(([p, q]) => bar(name, p.x, p.y, q.x, q.y, wide)));
  // The edges lie under both, so that none covers a ring or a stroke.
  return [...rings.slice(0, 2), ...strokes, ...rings.slice(2)];
}

/** One entry of the line under the squares: a sample, its words, and where both lie. */
interface Entry {
  readonly look: "child" | "other" | "out";
  readonly text: string;
  readonly box: Box;
}

// Every entry has its place whether or not the step hides it, so that none moves.
function legend(l: PlacesLayout, lang: Language): readonly Entry[] {
  const { size, sample, gap } = PLACES[l.device].legend;
  const w = said(lang);
  const texts = [
    ["child", w.you],
    ["other", w.other],
    ["out", placesWords(lang).out],
  ] as const;
  const wide = texts.map(([, text]) => sample + 6 + reckoned(text, size) * 1.05 + 4);
  const all = wide.reduce((sum, one) => sum + one, 0) + gap * (texts.length - 1);
  let x = l.legend.x + (l.legend.width - all) / 2;
  return texts.map(([look, text], i) => {
    const width = wide[i] as number;
    const box = { ...l.legend, x, width };
    x += width + gap;
    return { look, text, box };
  });
}

function legendItems(l: PlacesLayout, { lang, hidden }: Over): Item[] {
  const { size, sample } = PLACES[l.device].legend;
  return legend(l, lang)
    .filter(({ look }) => look !== "out" || !hidden.has(OUT))
    .flatMap(({ look, text, box }): Item[] => {
      const y = box.y + (box.height - sample) / 2;
      const words = { ...box, x: box.x + sample + 6, width: box.width - sample - 6 };
      return [
        face(`square ${look}`, { x: box.x, y, width: sample, height: sample }, 3),
        roomed("legend", words, size, text),
      ];
    });
}

/** Everything a view lays under the marks, back to front. */
export function placesItems(seen: PlacesSeen, l: PlacesLayout, over: Over): Item[] {
  const now = nowOf(seen, over);
  const { lang, hidden } = over;
  const sizes = SIZES[l.device];
  const items: Item[] = [];
  if (l.turn !== null) {
    const ended = free(seen.scene.ground.places, positionIn(now).covered).length === 0;
    items.push(
      roomed(ended ? "turn end" : "turn", l.turn, sizes.turn.size, lineSaid(seen, now, lang)),
    );
  }
  items.push(...squareItems(seen, l, now, hidden.has(OUT)));
  if (isOthers(seen) && l.answer !== null) {
    const { x, width } = l.answer;
    items.push(
      face("button", l.answer, l.answer.height / 2),
      roomed(
        "button-face",
        { ...l.answer, x: x + 6, width: width - 12 },
        sizes.button.size,
        answerSaid("places", lang),
      ),
    );
  }
  return [...items, ...legendItems(l, over)];
}

/** Whether the turn is the opponent's own, by its button. */
const isOthers = ({ scene, state }: PlacesSeen): boolean => {
  const { covered, turn } = positionIn(standingOf(scene, state));
  return (
    scene.plays.has("cover") && turn === "other" && free(scene.ground.places, covered).length > 0
  );
};

/** The marks of a showing: the next square or the answer ringed, and the opponent's in dashes. */
export function placesMarks(showing: Showing | undefined): Mark[] {
  if (showing === undefined) return [];
  return [
    ...showing.theirs.map((id) => ({ id, kind: "leads" })),
    ...[...new Set([...showing.next, ...showing.answer])].map((id) => ({ id, kind: "answer" })),
  ];
}

/** Every part the panel reports at a view, in the kind's order, with what it shows. */
export function placesPartsOf(seen: PlacesSeen, l: PlacesLayout, over: Over): StagePart[] {
  const { lang, hidden, showing } = over;
  const { scene, state } = seen;
  const now = nowOf(seen, { ...over, moment: undefined });
  const out = barred(scene.ground.places, positionIn(now).covered);
  const [w, g] = [placesWords(lang), said(lang)];
  const looks = (n: number): string => {
    const id = squarePart(n);
    return [
      now.child.includes(n) ? w.byChild : "",
      now.other.includes(n) ? w.byOther : "",
      out.includes(n) && !hidden.has(OUT) ? w.barred : "",
      now.pair.includes(n) ? w.lit : "",
      showing?.next.includes(id) === true ? g.next : "",
      showing?.answer.includes(id) === true ? g.answer : "",
      showing?.theirs.includes(id) === true ? w.theirs : "",
    ]
      .filter((text) => text !== "")
      .join(", ");
  };
  return placesParts(scene, [...hidden], state).flatMap((part): StagePart[] => {
    const { id } = part;
    if (part.of === "square") {
      return [{ id, label: squareSaid(part.n, lang), look: looks(part.n), box: boxOf(l, part.n) }];
    }
    if (part.of === "turn") {
      return l.turn === null
        ? []
        : [{ id, label: lineSaid(seen, now, lang), look: "", box: l.turn }];
    }
    if (part.of === "answer") {
      const look = showing?.next.includes(id) === true ? g.next : "";
      return l.answer === null
        ? []
        : [{ id, label: answerSaid("places", lang), look, box: l.answer }];
    }
    const { box } = legend(l, lang).at(-1) as Entry;
    return [{ id, label: w.out, look: out.join(", "), box }];
  });
}

/**
 * What a tap acts on: each free square while the learner moves, or the opponent's button; on a
 * scene that asks a partner, every square but the one asked of. A square nobody may cover is no
 * target.
 */
export function placesTargets(seen: PlacesSeen, l: PlacesLayout): Aimed[] {
  const { scene, state } = seen;
  const target = (n: number): Aimed => ({ id: squarePart(n), box: boxOf(l, n) });
  const { goal, ground } = scene;
  if (goal?.asks === "partner") {
    return l.squares
      .map((_, i) => i + 1)
      .filter((n) => n !== goal.of)
      .map(target);
  }
  if (!scene.plays.has("cover")) return [];
  if (isOthers(seen)) return l.answer === null ? [] : [{ id: ANSWER, box: l.answer }];
  return free(ground.places, positionIn(standingOf(scene, state)).covered).map(target);
}

/** The move a tap on a part makes; none for a part no tap acts on. */
export function placesAct({ goal, ground }: PlacesScene, part: string): PlacesMove | undefined {
  if (part === ANSWER) return { answer: 1 };
  const n = Number(/^square-(\d+)$/.exec(part)?.[1]);
  if (!Number.isInteger(n) || n > countOf(ground.places)) return undefined;
  return goal?.asks === "partner" ? { partner: { of: goal.of, to: n } } : { cover: n };
}

/** The parts a move's taps land on, which a lesson's next tap marks; none for partners a fork lights. */
export function placesMoved(move: PlacesMove): readonly string[] {
  if ("answer" in move) return [ANSWER];
  if ("cover" in move) return [squarePart(move.cover)];
  return "to" in move.partner ? [squarePart(move.partner.to)] : [];
}

/** What is said after a tap: the line over the squares now. */
export const placesAfter = (parts: readonly StagePart[]): string =>
  parts.find(({ id }) => id === TURN)?.label ?? "";
