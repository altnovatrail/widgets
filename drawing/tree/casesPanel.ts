// The panel of tree for a scene of equal cases, with no DOM: its picture by the scene's own mode,
// the solver's showing of its answer, what a tap plays and the parts a move acts on.

import { inCases, towardGoal, type WithCases } from "../../kinds/tree/cases.js";
import type { Move, Scene, State } from "../../kinds/tree/kind.js";
import { casePart, countPart } from "../../kinds/tree/middle.js";
import { ALL } from "../../kinds/tree/partners.js";
import { device } from "../cards/picture.js";
import type { StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import { saidOf } from "./boardText.js";
import { type CasesLayout, type CasesPicture, type CaseTap, nowOf } from "./casesPicture.js";
import { casesWords } from "./casesText.js";
import { middlePicture } from "./middlePicture.js";
import { partnersPicture } from "./partnersPicture.js";
import { NOTHING, type Showing } from "./showings.js";
import type { Language } from "./text.js";
import { throwsPicture } from "./throwsPicture.js";

function pictureOf(scene: WithCases, width: number, hosted: boolean): CasesPicture {
  const { cases } = scene;
  if (cases.mode === "partners") return partnersPicture({ ...scene, cases }, width, hosted);
  if (cases.mode === "middle") return middlePicture({ ...scene, cases }, width, hosted);
  return throwsPicture({ ...scene, cases }, width);
}

export function casesLayout(scene: WithCases, width: number, hosted: boolean): CasesLayout {
  const picture = pictureOf(scene, width, hosted);
  const { height } = picture;
  return { device: device(width), width, height, figures: [], options: [], stamps: [], picture };
}

/** The part a move of these modes acts on; none for a claim, or for every cell of a sum. */
export function casesMoved(move: Move): readonly string[] {
  if ("swap" in move) return [move.swap];
  if ("all" in move) return [ALL];
  if ("case" in move) return [casePart(move.case)];
  if ("ends" in move) return [countPart(move.ends)];
  return "lucky" in move ? [move.lucky] : [];
}

/**
 * The answer of a scene of equal cases: of a number, the cards, the cases or the cells it counts and
 * their working; of a state, the next part to tap ringed, or of the cells to mark every one shown.
 * Refused with no goal, `no-goal`, and where the state meets the goal already, `no-answer`.
 */
export function casesAnswer(scene: WithCases, state: State): Showing | string {
  const { goal } = scene.cases;
  if (goal === null) return "no-goal";
  const { next, met } = towardGoal(scene.cases, state);
  if (met) return "no-answer";
  if (next.length === 0 || goal.cases === "mark") return { ...NOTHING, answered: true };
  return { ...NOTHING, framed: next.flatMap(casesMoved) };
}

/** What a showing rings on a layout: the parts it names that the panel lays. */
export const casesMarks = (showing: Showing | undefined): Mark[] =>
  (showing?.framed ?? []).map((id) => ({ id, kind: "answer" }));

/** The parts under a showing, each that it rings said so; the answer laid, the picture says itself. */
export const casesShownSaid = (
  parts: readonly StagePart[],
  { framed }: Showing,
  lang: Language,
): StagePart[] =>
  parts.map((part) =>
    framed.includes(part.id) ? { ...part, look: saidOf(part.look, casesWords(lang).answer) } : part,
  );

/** What a tap may land on at a state, in the order of the parts. */
export const casesTaps = (l: CasesLayout, scene: Scene, state: State): readonly CaseTap[] =>
  inCases(scene) ? l.picture.taps(nowOf(scene, state, "en")) : [];
