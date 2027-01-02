// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene, its layout and the taps it plays, so a new member of the scene counts
// here with no change.
import { brokenBy, wayOf } from "../../kinds/cards/circles.js";
import { cards } from "../../kinds/cards/index.js";
import { laid } from "../../kinds/cards/kind.js";
import type { AnyState, ModeScene } from "../../kinds/cards/modes.js";
import { isGap, regionIds } from "../../kinds/cards/scene.js";
import { heapsPanel } from "./heaps.js";
import { examples, layout } from "./layout.js";
import type { ModePanel } from "./modePanel.js";
import { modeText } from "./modeText.js";
import { creature } from "./picture.js";
import { placesPanel } from "./places.js";
import { setPanel } from "./set.js";
import { isThings } from "./things.js";
import { isTiles } from "./tiles.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/cards/vectors/`. */
export const SAMPLE: readonly string[] = [
  "attributes-2-fork.json",
  "attributes-4-fork.json",
  "attributes-5-box.json",
  "attributes-circles-numbers-has-two.json",
  "circles-choose-part.json",
  "circles-fill-totals.json",
  "circles-key-fill.json",
  "dominoes-four-upright-nineteen.json",
  "dominoes-ring-closes.json",
  "enumeration-6-fork.json",
  "enumeration-6-riddle.json",
  "key.json",
  "lesson-dominoes-fork.json",
  "lesson-dominoes-key.json",
  "lesson-count-fork.json",
  "lesson-count-key.json",
  "limit.json",
  "places-cases.json",
  "primes-and-factors-6-key-heaps.json",
  "primes-and-factors-6-key-primes.json",
  "recog.json",
  "remainders-6-fork.json",
  "remainders-6-key.json",
  "riddle.json",
  "where-to-start-6-fork.json",
  "where-to-start-6-key-months.json",
];

/** The width of the test host's iframe in CSS pixels, at which the engines play the vectors. */
export const PLAYED_AT = 640;

const members = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/**
 * The members of a scene's parts that the panel does not draw or play yet, by the part that gives
 * them: until it does, the engines, the sample and the handles' tests leave out every vector whose
 * scene gives one; `just look` and the author's page still lay such a vector, as the panel draws
 * the rest. A new member of the scene the panel does not draw yet goes here.
 */
export const UNDRAWN: Readonly<
  Record<"card" | "group" | "option" | "choose" | "goal", readonly string[]>
> = {
  card: [],
  group: [],
  option: [],
  choose: [],
  goal: [],
};

/**
 * Whether the panel draws every member the vector's scene gives: a holder too only on a group of
 * things alone, since a group that mixes things with creatures or tasks is laid as theirs is.
 */
export const isDrawn = (vector: { readonly scene: unknown }): boolean => {
  const scene = members(vector.scene);
  const groups = list(scene.groups).map(members);
  const mixed = groups.some(
    (g) => g.holder !== undefined && !list(g.cards).every((c) => members(c).picture !== undefined),
  );
  if (mixed) return false;
  const given = {
    card: groups.flatMap((g) => list(g.cards).map(members)),
    group: groups,
    option: list(scene.options).map(members),
    choose: [members(scene.choose)],
    goal: [members(scene.goal)],
  };
  return Object.entries(given).every(([part, items]) =>
    items.every((item) =>
      Object.keys(item).every((name) => !UNDRAWN[part as keyof typeof UNDRAWN].includes(name)),
    ),
  );
};

const chosenCount = (state: unknown): number => {
  const chosen = (state as { chosen?: unknown } | undefined)?.chosen;
  return Array.isArray(chosen) ? chosen.length : 0;
};

const panels = {
  heaps: heapsPanel,
  set: setPanel,
  places: placesPanel,
} as unknown as Readonly<Record<ModeScene["mode"], ModePanel<ModeScene, AnyState>>>;

/**
 * What a vector of a mode with a root member of its own draws and plays: its mode, each look of a
 * figure it lays at any of its states, and each move, one that takes back told apart.
 */
function modeThings(scene: ModeScene, vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>([scene.mode]);
  const look = { says: modeText("en"), hidden: [], hosted: false };
  const now = { taken: null, answered: false };
  const draw = (state: unknown): void => {
    const { figures } = panels[scene.mode].laid(scene, state as AnyState, PLAYED_AT, look, now);
    for (const figure of figures) found.add(figure.look);
  };
  draw((vector.start as { readonly state: unknown }).state);
  for (const step of vector.sequences.flat()) {
    if (step.state === undefined) continue;
    draw(step.state);
    const [name] = Object.keys(step.move as object);
    found.add(`${scene.mode}: ${name}`);
  }
  return found;
}

/**
 * What a vector draws and plays, each thing a few words: creatures and their words, cards of
 * tasks, things, holders side by side, a band of groups that only show, the group a goal learns
 * from, medium cards, cards in more than one line, options, the table, one choice or many; tiles
 * apart, upright, in a chain or round a ring, a gap, a hidden or blank half and a cloud; and each
 * tap it plays to a state — on a card or an option, one that chooses under one choice or many, one
 * that lets go, one that lays a count and one that takes it back, one that lays a tile, turns it,
 * tries it or takes the try back —, with the numbers and the faded things it lays; two circles or
 * three, their labels in the corners, the totals of parts together, the box round them, the counts
 * outside them and the tap that writes one, things or number cards in their parts, a part a tap
 * chooses, a slot of a part or of a circle's total, each tap that writes a number in a slot or
 * takes it back, and the parts supposed, taken back, and the circles they break. A vector the kind
 * does not take, with no start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = cards.read(vector.scene);
  if (!read.ok) return found;
  if ("mode" in read.scene) return modeThings(read.scene, vector);
  const scene = read.scene;
  const l = layout(scene, PLAYED_AT);
  const tiled = scene.groups.filter(isTiles);
  for (const group of tiled) {
    found.add(
      group.layout === "chain" || group.layout === "ring"
        ? group.layout
        : group.upright
          ? "tiles upright"
          : "tiles apart",
    );
    for (const card of group.cards) {
      if (isGap(card)) found.add("gap");
      else if (card.tile?.includes("?") === true) found.add("hidden half");
      if (card.tile?.includes("cloud") === true) found.add("cloud");
      if (card.tile?.includes(0) === true) found.add("blank half");
    }
  }
  const circles = scene.circles;
  if (circles !== null) {
    found.add(circles.sets.length === 3 ? "three circles" : "two circles");
    if (circles.totals.length > 0) found.add("totals of parts");
    if (circles.outside !== null) found.add("box round circles");
    if (circles.miss !== null) found.add("counts outside circles");
    if (l.circles?.shaped === true && circles.sets.length === 2)
      found.add("two circles in corners");
    const held = scene.groups.find((g) => g.id === circles.cards)?.cards ?? [];
    if (held.some((card) => card.picture !== null)) found.add("things in circles");
    if (held.some((card) => card.number !== null)) found.add("number cards");
    if (scene.choose?.regions === true) found.add("parts to choose");
    for (const slot of circles.fill?.at ?? []) {
      found.add(slot.startsWith("circle-") ? "slot of a total" : "slot of a part");
    }
  }
  const all = scene.groups
    .filter((g) => !isThings(g) && !isTiles(g) && g.id !== circles?.cards)
    .flatMap((g) => g.cards);
  if (all.some((card) => card.text === null)) found.add("creatures");
  if (all.some((card) => card.text === null && creature(scene, card).words.length > 0)) {
    found.add("words");
  }
  if (all.some((card) => card.text !== null)) found.add("tasks");
  const holders = l.groups.filter((g) => g.backdrop !== null);
  if (holders.length > 0) found.add("things");
  if (holders.some((g) => g.holder !== null)) found.add("holders");
  const held = holders.filter((g) => g.holder !== null);
  if (new Set(held.map((g) => g.box.y)).size < held.length) found.add("holders side by side");
  if (examples(scene).size > 0) found.add("band");
  if (l.cards.some((card) => card.learn)) found.add("group learnt from");
  if (
    scene.groups.some(
      (g) => !isThings(g) && !isTiles(g) && !examples(scene).has(g.id) && g.cards.length > 5,
    )
  ) {
    found.add("medium cards");
  }
  const tileGroups = new Set(tiled.map((g) => g.id));
  for (const group of l.groups.filter((g) => g.backdrop === null && !tileGroups.has(g.id))) {
    const tops = new Set(l.cards.filter((c) => c.group === group.id).map((c) => c.box.y));
    if (tops.size > 1) found.add("cards in lines");
  }
  if (scene.options.length > 0) found.add("options");
  if (scene.table !== null) found.add("table");
  if (scene.choose !== null) found.add(scene.choose.many ? "choose many" : "choose one");
  const options = new Set(scene.options.map((o) => o.id));
  let before = 0;
  for (const sequence of vector.sequences) {
    before = 0;
    for (const step of sequence) {
      if (step.state === undefined) continue;
      const state = step.state as Parameters<typeof laid>[1];
      const shown = laid(scene, state);
      if (shown.numbered.length > 0) found.add("numbers");
      if (shown.faded.length > 0) found.add("faded things");
      if (Object.hasOwn(step.move as object, "count")) {
        found.add(
          state.counted === undefined ? "tap that takes a count back" : "tap that lays a count",
        );
        continue;
      }
      const move = step.move as object;
      if (Object.hasOwn(move, "fill")) {
        const { at, number } = (step.move as { fill: { at: string; number: number } }).fill;
        const filled = (state as { filled?: Record<string, number> }).filled?.[at];
        found.add(filled === number ? "tap that writes a number" : "tap that takes a number back");
        continue;
      }
      if (Object.hasOwn(move, "miss")) found.add("tap that writes a count outside");
      if (Object.hasOwn(move, "suppose")) {
        const way = (state as { supposed?: object }).supposed;
        found.add(way === undefined ? "supposition taken back" : "counts supposed");
        if (brokenBy(scene, wayOf(circles, way)).length > 0) found.add("circles broken");
      }
      if (Object.hasOwn(move, "place")) found.add("tap that lays a tile");
      if (Object.hasOwn(move, "turn")) found.add("tap that turns a tile");
      if (Object.hasOwn(move, "try")) {
        found.add(
          state.tried === undefined ? "tap that takes a try back" : "tap that tries a tile",
        );
      }
      if (!Object.hasOwn(move, "choose")) continue;
      const id = (step.move as { choose?: unknown }).choose;
      const after = chosenCount(step.state);
      found.add(
        options.has(id as string)
          ? "tap on an option"
          : (regionIds as readonly unknown[]).includes(id)
            ? "tap on a part"
            : "tap on a card",
      );
      if (after < before) found.add("tap that lets go");
      else if (scene.choose?.many === true) found.add("tap that adds to many");
      before = after;
    }
  }
  return found;
}
