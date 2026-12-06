// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with SVG or with a touch shows on each thing at least once, at a
// fraction of the time. The panel has no motion, so the sample is played once. What a vector draws
// is read from its scene, its layout and the taps it plays, so a new member of the scene counts
// here with no change.
import { cards } from "../../kinds/cards/index.js";
import { countForms } from "../../kinds/cards/scene.js";
import { examples, layout } from "./layout.js";
import { creature } from "./picture.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/cards/vectors/`. */
export const SAMPLE: readonly string[] = [
  "fork-taps.json",
  "key.json",
  "limit.json",
  "recog.json",
  "riddle.json",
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
 * the rest. Every list is empty once the panel draws things, holders, counts and tiles.
 */
export const UNDRAWN: Readonly<
  Record<"card" | "group" | "option" | "choose" | "goal", readonly string[]>
> = {
  card: ["picture", "tile"],
  group: ["holder", "layout", "upright"],
  option: ["number", "groups", "sign", "values", "count", "try"],
  choose: ["number", "options"],
  goal: [...countForms, "domino"],
};

/** Whether the panel draws every member the vector's scene gives. */
export const isDrawn = (vector: { readonly scene: unknown }): boolean => {
  const scene = members(vector.scene);
  const groups = list(scene.groups).map(members);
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

/**
 * What a vector draws and plays, each thing a few words: creatures and their words, cards of
 * tasks, a band of groups that only show, the group a goal learns from, medium cards, cards in
 * more than one line, options, the table, one choice or many; and each tap it plays to a state —
 * on a card or an option, one that chooses under one choice or many, and one that lets go. A
 * vector the kind does not take, with no start, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const read = cards.read(vector.scene);
  if (!read.ok) return found;
  const scene = read.scene;
  const l = layout(scene, PLAYED_AT);
  const all = scene.groups.flatMap((g) => g.cards);
  if (all.some((card) => card.text === null)) found.add("creatures");
  if (all.some((card) => card.text === null && creature(scene, card).words.length > 0)) {
    found.add("words");
  }
  if (all.some((card) => card.text !== null)) found.add("tasks");
  if (examples(scene).size > 0) found.add("band");
  if (l.cards.some((card) => card.learn)) found.add("group learnt from");
  if (scene.groups.some((g) => !examples(scene).has(g.id) && g.cards.length > 5)) {
    found.add("medium cards");
  }
  for (const group of l.groups) {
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
      const id = (step.move as { choose?: unknown }).choose;
      const after = chosenCount(step.state);
      found.add(options.has(id as string) ? "tap on an option" : "tap on a card");
      if (after < before) found.add("tap that lets go");
      else if (scene.choose?.many === true) found.add("tap that adds to many");
      before = after;
    }
  }
  return found;
}
