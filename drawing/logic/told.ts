// What the solver's showings of logic lay, read off the scene's goal with no search of moves and
// worked out with no DOM. The answer: the item among the options that answers framed, and the match as
// far as the clues decide it — a tick in the cell of each pair, a cross in each cell a name has
// lost, each pair in its slot —; where the clues cannot tell, the option framed, the first match of
// the witness laid faded and each pair of the second ringed where it differs. A step of the
// derivation the key's witness holds: in the table a cross where the name loses a thing and a tick
// where one is left to it, a try's own steps faded; on a row with no table, the name crossed under
// each place it loses and laid under the one left to it; and the line that says why. Of a goal on
// what goes with a thing, the heads of the two framed and, in its last step, those it loses
// crossed. On tellers a
// step is a case of the table and the answer all of them, laid by tellersShown.ts. A showing is
// the scene's, so it shows past the kind's limits; it covers what the learner put in a slot, so
// the panel lets it go once it lays another version.
import type { Step } from "../../cores/constraints.js";
import { GIVEN } from "../../kinds/line/clues.js";
import { UNTOLD } from "../../kinds/line/things.js";
import type { Scene, State } from "../../kinds/logic/kind.js";
import {
  clueAt,
  type Match,
  matchOf,
  subjectOf,
  TABLES,
  valuesOf,
  variablesOf,
} from "../../kinds/logic/match.js";
import { headPart } from "../../kinds/logic/parts.js";
import { stepsAlone } from "../../kinds/logic/pictures.js";
import { boxPart, thingsOf } from "../../kinds/logic/scene.js";
import type { Pair } from "../../kinds/logic/suppose.js";
import type { Stamp } from "../cells/flatThings.js";
import type { SceneShowings } from "../handles.js";
import type { Drawn } from "../line/shapes.js";
import { decidedBy, reasonsOf, strandedBy } from "../line/told.js";
import type { Mark } from "../solver.js";
import { inSlot, type LaidSlot, type Layout, type Written } from "./layout.js";
import { cross, tick } from "./picture.js";
import { type Held, pairParts, type StateLaid, slotHolds } from "./showing.js";
import { caseShown, type TruthShown, truthLaid, truthShown } from "./tellersShown.js";
import { caseStepSaid, type Language, type StepSaid, stepSaid } from "./text.js";

/**
 * A pair a showing marks, a name with a member of what: ticked where the name has it, crossed
 * where the name has lost it; faded where it is one of two matches or a try's own step.
 */
export interface Marked {
  readonly name: string;
  readonly member: string;
  readonly mark: "tick" | "cross";
  readonly faded: boolean;
}

/**
 * What a showing lays: the pairs marked, each cell at most once; the items among the options framed;
 * the pairs ringed, where another match differs; and, of a step, what the panel says of it.
 */
export interface Showing {
  readonly pairs: readonly Marked[];
  readonly box: readonly string[];
  readonly rings: readonly Pair[];
  /** Of what goes with a thing, the things at whose heads the pair stands and those it is not. */
  readonly heads?: { readonly framed: readonly string[]; readonly crossed: readonly string[] };
  readonly step?: StepSaid;
  /** On a scene of tellers, the cases shown, in place of pairs. */
  readonly truth?: TruthShown;
  /** Of a picture of its own, the state the solver lays, and the parts that answer, framed. */
  readonly picture?: { readonly state: State; readonly framed: readonly string[] };
}

/** A panel that lays the solver's showings. */
export type Showings = SceneShowings<Showing>;

/** One showing at a time, the step or the answer: the later of a version stands alone. */
export const latest = (_before: Showing, showing: Showing): Showing => showing;

/** A showing of a picture of its own: what the solver lays there. */
const pictureShown = (state: State, framed: readonly string[]): Showing => ({
  pairs: [],
  box: [],
  rings: [],
  picture: { state, framed },
});

const idsOf = (members: readonly { readonly id: string }[]): readonly string[] =>
  members.map((member) => member.id);

/**
 * The answer of the scene's goal. Told: its item of the box framed, and the match as far as the
 * clues decide it, which may be less than the whole — each name with one member left ticked there,
 * and crossed on every member it has lost; of what goes with a thing, the two things' heads framed
 * too. Untold: the option framed, the first match of the two
 * that answer apart ticked faded, and each pair of the second ringed where the two differ.
 * On tellers, every case tried, with the option that answers framed. Of a picture of its own, the
 * last state the solver lays, with the parts that answer framed. Refused where the scene has no
 * goal.
 */
export function answerShown(scene: Scene): Showing | "no-goal" {
  if (scene.alone !== null) {
    const state = stepsAlone(scene.alone).at(-1);
    const ask = scene.alone.goal?.ask;
    return state === undefined
      ? "no-goal"
      : pictureShown(state, ask?.key === "parts" ? ask.parts : []);
  }
  if (scene.truth !== null && scene.truthAnswer !== null) {
    const box = ["told" in scene.truthAnswer ? scene.truthAnswer.told : UNTOLD];
    return { pairs: [], box, rings: [], truth: truthShown(scene.truth) };
  }
  const { answer } = scene;
  if (answer === null) return "no-goal";
  const variables = variablesOf(scene);
  const members = idsOf(thingsOf(scene));
  if ("untold" in answer) {
    const [first, second] = answer.untold;
    const pairOf = (solution: readonly number[], i: number): Pair => [
      (variables[i] as { name: string }).name,
      members[solution[i] as number] as string,
    ];
    return {
      pairs: variables.map((_, i) => {
        const [name, member] = pairOf(first, i);
        return { name, member, mark: "tick", faded: true };
      }),
      box: [UNTOLD],
      rings: variables.flatMap((_, i) => (first[i] === second[i] ? [] : [pairOf(second, i)])),
    };
  }
  const left = decidedBy(matchOf(scene).problem, answer.steps);
  const lists = valuesOf(scene);
  const pairs = variables.flatMap(({ name, list }, i) => {
    const values = left[i] as readonly number[];
    return (lists[list] as readonly number[]).flatMap((value): Marked[] => {
      const member = members[value] as string;
      if (!values.includes(value)) return [{ name, member, mark: "cross", faded: false }];
      return values.length === 1 ? [{ name, member, mark: "tick", faded: false }] : [];
    });
  });
  const { question } = scene;
  const heads =
    question !== null && "with" in question
      ? { heads: { framed: [question.with, answer.told], crossed: [] } }
      : {};
  return { pairs, box: [answer.told], rings: [], ...heads };
}

/** Whether the panel lays a table or a row of places, or slots of things, to mark a step in. */
const marksSteps = (scene: Scene): boolean =>
  scene.table || scene.row !== null || scene.fill === "what";

/**
 * Step n, from 1, of the derivation the key's witness holds, by the witness's own count: the name
 * crossed on each member it lost and ticked on the one left to it; and why — the clues by their
 * places in the statement's order, never their words, or a try and the name it leaves with
 * nothing. A try is one step, as the witness has it: the pair tried crossed, and its own steps
 * marked faded, a cross over a tick where a later step of the try takes it back. The last step of a
 * goal on what goes with a thing marks no cell: the heads of the things it loses are crossed, and
 * those of the thing and of the one left to it framed. On tellers a step
 * is a case of the table, by its row, whatever the answer; of a picture of its own, the state the
 * solver lays by then. Refused where
 * the scene has no goal; where the answer has no derivation — untold, whose witness is two
 * matches —; where the panel lays nothing to mark a step in; and where no step is numbered n.
 */
export function stepShown(
  scene: Scene,
  n: number,
): Showing | "no-goal" | "no-steps" | "nothing-to-mark" | "no-step" {
  if (scene.alone !== null) {
    if (scene.alone.goal === null) return "no-goal";
    const state = stepsAlone(scene.alone)[n - 1];
    return state === undefined ? "no-step" : pictureShown(state, []);
  }
  if (scene.truth !== null && scene.truthAnswer !== null) {
    const truth = caseShown(scene.truth, n);
    return truth === undefined ? "no-step" : { pairs: [], box: [], rings: [], truth };
  }
  const { answer } = scene;
  if (answer === null) return "no-goal";
  if (!("told" in answer) || answer.steps.length === 0) return "no-steps";
  if (!marksSteps(scene)) return "nothing-to-mark";
  const step = answer.steps[n - 1];
  if (step === undefined) return "no-step";
  const members = idsOf(thingsOf(scene));
  const marked = new Map<string, Marked>();
  const heads = { framed: [] as string[], crossed: [] as string[] };
  const mark = (of: Step, faded: boolean) => {
    const subject = subjectOf(scene, of.variable);
    if ("thing" in subject) {
      if (faded) return;
      const [lost, left] = [of.lost, of.left].map((v) => v.map((i) => members[i] as string));
      heads.crossed.push(...(lost ?? []));
      heads.framed.push(subject.thing, ...(left?.length === 1 ? left : []));
      return;
    }
    const name = (scene.who[subject.name] as { id: string }).id;
    const pairs = [
      ...of.lost.map((value) => ({ value, mark: "cross" as const })),
      ...(of.left.length === 1 ? [{ value: of.left[0] as number, mark: "tick" as const }] : []),
    ];
    for (const pair of pairs) {
      const member = members[pair.value] as string;
      const key = `${name} ${member}`;
      // The step's own mark stands; within a try, the cross that takes a tick back.
      if (marked.get(key)?.faded === false) continue;
      marked.set(key, { name, member, mark: pair.mark, faded });
    }
    if ("tried" in of) for (const inner of of.tried) mark(inner, true);
  };
  mark(step, false);
  const stranded = "tried" in step ? strandedBy(step.tried) : undefined;
  return {
    pairs: [...marked.values()],
    box: [],
    rings: [],
    ...(heads.framed.length > 0 ? { heads } : {}),
    step:
      "by" in step
        ? { n, by: whyOf(scene, matchOf(scene), step.by) }
        : { n, stuck: strandedName(scene, stranded ?? step.variable) },
  };
}

/** The name a step's variable is of, as the scene gives it, or the thing its last step is of. */
function strandedName(scene: Scene, variable: number): string {
  const subject = subjectOf(scene, variable);
  return "thing" in subject ? subject.thing : (scene.who[subject.name] as { name: string }).name;
}

/**
 * Why a step takes values, as the panel says it. The two tables together stand under GIVEN, whose
 * words the panel has its own of on two lists, where no pair is given.
 */
function whyOf(scene: Scene, match: Match, by: readonly number[]) {
  const clues = by.map((index) => clueAt(match, index)).map((id) => (id === TABLES ? GIVEN : id));
  return reasonsOf([...clues.keys()], clues, scene.clues);
}

/** What a showing lays over the panel. */
export interface ToldLaid extends StateLaid {
  /** The ticks and the crosses, which lie over the showing's own pictures and words. */
  readonly figures: readonly Drawn[];
  /** The slots the showing writes in, by their members: what the state holds there is left out. */
  readonly covered: ReadonlySet<string>;
  /** The marks on parts, which lie under the state's: the items framed, the pairs ringed. */
  readonly marks: readonly Mark[];
  /** What the panel says under itself, of a step; null of an answer. */
  readonly line: string | null;
}

const NOTHING: ToldLaid = {
  figures: [],
  stamps: [],
  written: [],
  covered: new Set(),
  marks: [],
  line: null,
};

/** The slot of a pair: of its member where the slots stand for what, of its name otherwise. */
const slotOf = (l: Layout, pair: Marked): LaidSlot | undefined =>
  l.slots.find((slot) => slot.of === (slot.group === "what" ? pair.member : pair.name));

/**
 * Where a showing lies on the panel, at the state laid; nothing where none is shown. In the table,
 * every pair in its cell, but a tick the scene's own stands in. In the slots: of an answer, each
 * pair ticked, as a name or a picture in the solver's look; of a step, where the panel has no
 * table, the name under the place it is ticked on, and crossed under each place it lost — a try's
 * own steps aside, since a slot holds one name. A slot whose member the scene gives is left as it
 * is, and so is one that holds the pair already; any other the showing writes in place of what the
 * state holds there, and a member it lays leaves the slot the state has it in.
 */
export function toldLaid(
  scene: Scene,
  held: Held,
  l: Layout,
  showing: Showing | undefined,
  lang: Language,
): ToldLaid {
  if (showing === undefined) return NOTHING;
  if (scene.truth !== null && showing.truth !== undefined) {
    const { cases, n } = showing.truth;
    const laid = truthLaid(scene.truth, l, showing.truth, "shown");
    const framed = showing.box.map((id) => ({ id: boxPart(id), kind: "answer" }));
    const [tried] = cases;
    return {
      ...NOTHING,
      ...laid,
      marks: [...framed, ...laid.marks],
      line:
        n === undefined || tried === undefined ? null : caseStepSaid(scene.truth, n, tried, lang),
    };
  }
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const written: Written[] = [];
  const covered = new Set<string>();
  /** Each member a tick lays in a slot, with the slot, by its member. */
  const placed = new Map<string, string>();
  const step = showing.step !== undefined;
  for (const pair of showing.pairs) {
    const look = pair.faded ? "shown tried" : "shown";
    const drawn = pair.mark === "tick" ? tick : cross;
    const cell = l.table?.cells.find((c) => c.name === pair.name && c.thing === pair.member);
    const given = pair.mark === "tick" && scene.given.get(pair.name) === pair.member;
    if (cell !== undefined && !given) figures.push(drawn(`${pair.mark} ${look}`, cell.box));
    // An answer's crosses are the table's alone; a step is marked in the table where there is one.
    if (step ? l.table !== null || pair.faded : pair.mark === "cross") continue;
    const slot = slotOf(l, pair);
    if (slot === undefined || (pair.mark === "cross" && slot.group !== "what")) continue;
    const member = slot.group === "what" ? pair.name : pair.member;
    const holds = slotHolds(scene, held, slot);
    if (holds?.how === "given" || (pair.mark === "tick" && holds?.member === member)) continue;
    covered.add(slot.of);
    if (pair.mark === "tick") placed.set(member, slot.of);
    const laid = inSlot(scene, l.device, slot.box, member, look);
    stamps.push(...laid.stamps);
    written.push(...laid.written);
    if (pair.mark === "cross") figures.push(cross(`cross ${look}`, slot.box));
  }
  // A member stands in one slot: where the showing lays it, not where the state had it.
  for (const slot of l.slots) {
    const holds = slotHolds(scene, held, slot);
    if (holds === undefined || holds.how === "given") continue;
    if ((placed.get(holds.member) ?? slot.of) !== slot.of) covered.add(slot.of);
  }
  const ringed = new Set(showing.rings.flatMap((pair) => pairParts(scene, l, pair)));
  for (const id of showing.heads?.crossed ?? []) {
    const head = l.table?.things.find((thing) => thing.id === id);
    if (head !== undefined) figures.push(cross("cross shown", head.box));
  }
  return {
    figures,
    stamps,
    written,
    covered,
    marks: [
      ...showing.box.map((id) => ({ id: boxPart(id), kind: "answer" })),
      ...(showing.heads?.framed ?? []).map((id) => ({ id: headPart(id), kind: "answer" })),
      ...[...ringed].map((id) => ({ id, kind: "other" })),
    ],
    line: showing.step === undefined ? null : stepSaid(scene, showing.step, lang),
  };
}
