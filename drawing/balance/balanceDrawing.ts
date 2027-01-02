// The panel of balance as SVG in the widget's document: the balances with their things, the options
// as pills, the row of the chain with the things its places hold, or rows of shapes and numbers
// with their beams and the row of options, each shape's number written in it and what is taken off
// struck; the option chosen, the thing supposed with the balances that break it, the place chosen,
// the number and the shape chosen, and the "=" of a tipped row, marked over the panel; on a scene
// of moves the balances as the moves leave them, the thing chosen marked, what a fork supposes off
// a pan or on it; where the learner weighs, the things with their letters, the balance's answer and the
// log; or two groups on a beam at the mean with their distances, buttons and numbers; and the line under the panel saying why the rules refused a move; the learner's
// taps and keys as moves; and the marks of a lesson's step, the tutor's highlights and the keys'
// cursor; and the solver's showings the tutor asks for — the lower pans and the option that answers
// ringed, the chain laid faded on the row, on rows the shapes' numbers and the number asked written
// in the solver's colour. What lies where and what a touch means is worked out in layout.ts,
// rows.ts, trialLayout.ts, leverLayout.ts, leverShown.ts, leverGesture.ts, picture.ts, gesture.ts, rowGesture.ts, showing.ts, rowShowing.ts and answer.ts; the
// document, its touch, keys and camera are the panel's every kind shares, panelDrawing.ts; this
// module lays what is the kind's own.
import type { Move, Scene, State } from "../../kinds/balance/kind.js";
import type { End } from "../../kinds/balance/lever.js";
import { isLever, type LeverScene } from "../../kinds/balance/leverKind.js";
import { distancePart } from "../../kinds/balance/leverParts.js";
import { isRows, parts } from "../../kinds/balance/parts.js";
import { isTrial, type TrialScene } from "../../kinds/balance/trial.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Box } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import { placed as placedAt } from "../line/thing.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { allMarks, type Mark } from "../solver.js";
import {
  joined,
  type Showing,
  type Showings,
  showingMarks,
  shownItems,
  shownRow,
} from "./answer.js";
import { type Target, tapOn, targets } from "./gesture.js";
import { type Layout, layout, placed } from "./layout.js";
import { chosenEnd, type LeverTarget, leverTapOn } from "./leverGesture.js";
import { type LaidLever, layLever } from "./leverLayout.js";
import { leverFigures, toldNow } from "./leverShown.js";
import { leverRefused, leverWords } from "./leverText.js";
import { letteredFigures, rowFigures, type Shown, shownFigures } from "./picture.js";
import {
  drawnItems,
  heldUnder,
  type RowsHeld,
  rowMarks,
  rowNotes,
  rowStrokes,
  rowsHeldOf,
  sumWords,
  togetherNote,
} from "./rowShowing.js";
import {
  framedBoxes,
  heldMarks,
  heldOf,
  markBox,
  panelMarks,
  partBoxes,
  rowThings,
  shownParts,
  tapped,
} from "./showing.js";
import { refusedSaid, said, tapSaid, trialWords, weighSaid, weighWords } from "./text.js";
import { type TrialTarget, trialTapOn } from "./trialGesture.js";
import { buttonWords } from "./trialLayout.js";
import { trialSaid } from "./trialShowing.js";
import { type Held, weighTapOn } from "./weighGesture.js";

type Seen = View<Scene, State, Move>;

/**
 * The place of the row chosen, from 1, or on rows of shapes the shape chosen, every copy of it, or
 * on a scene of moves the thing chosen on its pan, or on a beam the distance chosen.
 */
type Chosen = {
  readonly place: number | null;
  readonly shape: string | null;
  readonly held?: Held | null;
  readonly end?: End;
};

/** Whether a scene is of moves on the balances of things, laid at the pans its state holds. */
const weighing = (scene: Scene): boolean => scene.moves.length > 0 && !isRows(scene);

/** Whether the learner tries moves on a balance: those of the scene, or a weighing of things alike. */
const tries = (scene: Scene): boolean => weighing(scene) || isTrial(scene);

/** Whether what a scene's state holds changes the parts laid: on the pans, in the new row, or on
 * a beam. */
const laidByState = (scene: Scene): boolean => tries(scene) || scene.join || isLever(scene);

export class BalanceDrawing
  extends ShowingPanelDrawing<Scene, State, Move, Layout, Target, Chosen, Showing>
  implements Showings
{
  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "balance", joined);
  }

  // The options' words where the scene gives none are the interface's, so the panel is laid in
  // the language; what a lesson's step hides moves no part shown. A scene of moves is laid at the
  // pans its state holds, and one that joins its rows with what its new row holds.
  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout {
    const { state, lesson } = this.view ?? {};
    return layout(scene, width, this.lang, hidden, state, lesson === undefined, hosted);
  }

  protected override buttons(scene: Scene): readonly string[] {
    const made = isLever(scene) ? ["step", "number"] : ["share", "button"];
    return parts(scene).flatMap(({ id, of }) => (made.includes(of) ? [id] : []));
  }

  // A move on the balances the rules refuse is said under the panel, and its undo and reset lie
  // over it, as a learner tries several moves.
  protected override refuses(scene: Scene): boolean {
    return tries(scene);
  }

  protected override barWords(scene: Scene): readonly string[] {
    return isTrial(scene) ? trialWords(this.lang) : weighWords(scene, this.lang);
  }

  protected override undoes(scene: Scene): boolean {
    return tries(scene);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const { held = null, end = null } = this.chosen ?? {};
    return shownParts(view.scene, view.state, l, this.lang, held, end);
  }

  protected override boxes(view: Seen, l: Layout): ReadonlyMap<string, Box> {
    return framedBoxes(this.shown(view, l), l);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(view.scene, l);
  }

  // A new scene, and every new state — the tap that filled the place, an undo, the tutor's move —,
  // takes the tutor's showings away; a new state of moves, or of the new row, is laid anew.
  protected turned(scene: boolean, state: boolean): void {
    if (state) this.unshown();
    const view = this.view;
    if (state && !scene && view !== undefined && laidByState(view.scene)) this.relay();
  }

  protected override spoken(): void {
    this.relay();
    this.owed = true;
  }

  // A tap on a target: its move played, or the place or the shape it chooses and what the panel
  // says of it.
  protected entered(view: Seen, l: Layout, target: Target): void {
    if ("alike" in target || "weigh" in target) {
      this.#weighed(view, target);
      return;
    }
    if ("written" in target || "writes" in target || "to" in target) {
      this.#levered(view.scene as LeverScene, l.lever as LaidLever, target);
      return;
    }
    if ("held" in target || "share" in target) {
      const laid = l.balances.some((b) => b.asked);
      const next = weighTapOn(view.scene, view.state, target, this.chosen?.held ?? null, laid);
      this.chosen = next.held === null ? undefined : { place: null, shape: null, held: next.held };
      const taken = next.move === undefined ? undefined : this.surface.play(next.move);
      if (taken !== undefined && !taken.ok) this.tell(refusedSaid(taken.reason, this.lang), true);
      else
        this.tell(
          weighSaid(view.scene, next.said, this.lang),
          next.said !== undefined && next.said !== "held",
        );
      this.lay();
      return;
    }
    const { place = null, shape = null } = this.chosen ?? {};
    const next = tapOn(view.scene, target, place, shape, l.row !== null);
    const chosen = { place: next.place, shape: next.shape ?? null };
    this.chosen = chosen.place === null && chosen.shape === null ? undefined : chosen;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    // A move on the new row says why it is refused; every other tap of options and rows only that it is.
    const why = taken?.ok === false && view.scene.join ? taken.reason : undefined;
    this.say(
      why === undefined ? tapSaid(next, taken?.ok ?? true, this.lang) : refusedSaid(why, this.lang),
    );
    this.lay();
  }

  // A tap where the learner weighs: the pans' answer said once they are weighed, or why not.
  #weighed(view: Seen, target: TrialTarget): void {
    const taken = this.surface.play(trialTapOn(view.scene as TrialScene, view.state, target));
    const laid = this.layout?.trial;
    if (!taken.ok) this.tell(refusedSaid(taken.reason, this.lang), true);
    else if (laid) this.tell(trialSaid(laid, "weigh" in target, this.lang), false);
    this.lay();
  }

  // A tap on a beam: its move played, which lays another state, or the distance it chooses.
  #levered(scene: LeverScene, laid: LaidLever, target: LeverTarget): void {
    const tap = leverTapOn(scene, laid, target, this.chosen?.end ?? null);
    this.chosen = "chosen" in tap ? { place: null, shape: null, end: tap.chosen } : undefined;
    const taken = "move" in tap ? this.surface.play(tap.move) : undefined;
    const why = taken?.ok === false ? leverRefused(taken.reason, this.lang) : "";
    this.say("said" in tap ? leverWords(this.lang).first : why);
    this.lay();
  }

  // The panel of a beam, what the solver tells laid in place of the learner's.
  #beam(
    scene: Scene & LeverScene,
    laid: LaidLever,
    showing: Showing | undefined,
    marks: Mark[],
  ): Laid {
    const told = showing?.lever ?? {};
    const now = toldNow(laid.now, told);
    const shown = layLever(scene, laid.width, laid.device, now, laid.hidden, laid.hosted);
    const figures = leverFigures(scene, shown, this.lang, told).map((f) =>
      f.room === undefined ? this.figure(f) : this.roomed(f, f.room),
    );
    const boxes = partBoxes(scene, { ...(this.layout as Layout), lever: shown }, this.lang);
    const w = leverWords(this.lang);
    return {
      label: w.panel,
      keys: laid.numbers.length > 0 ? w.keys.distance : w.keys.shift,
      figures: [
        ...figures,
        ...this.marked(marks, boxes, (mark, box) => markBox(mark.id, box, mark.kind, true)),
      ],
    };
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const scene = view.scene;
    if (isLever(scene) && l.lever !== null) {
      const end = chosenEnd(l.lever, this.chosen?.end ?? null);
      const marks = allMarks(
        tapped(scene, l.lever.now.pivot),
        view.lesson,
        undefined,
        this.highlights,
        cursor,
      );
      const picked = end === null ? [] : [{ id: distancePart(end), kind: "picked" }];
      return this.#beam(scene, l.lever, this.showing(view), [...picked, ...marks]);
    }
    const held = heldOf(scene, view.state);
    const showing = this.showing(view);
    const rowsHeld =
      l.rows === null
        ? undefined
        : heldUnder(rowsHeldOf(scene, view.state), showing?.values, showing?.asked);
    const { place = null, shape = null, held: picked = null } = this.chosen ?? {};
    const marks = [
      ...(showing === undefined ? [] : showingMarks(showing)),
      ...(l.rows === null ? [] : rowMarks(l.rows, rowsHeld as RowsHeld, shape)),
      ...heldMarks(l, picked),
      ...panelMarks(scene, held, place, view.lesson, this.highlights, cursor),
    ];
    const [label, keys] = this.#told(scene, l);
    const out: SVGElement[] = l.figures.map((drawn) => this.figure(drawn));
    for (const thing of [...placed(l), ...rowThings(scene, held, l)]) {
      const look = "look" in thing && thing.look !== undefined ? ` ${thing.look}` : "";
      out.push(this.#thing(thing.shown, thing.box, `thing${look}`));
    }
    for (const told of showing === undefined ? [] : shownRow(scene, held, showing, l)) {
      const p = told.place;
      const ground = { x: p.x + 1, y: p.y + 1, width: p.width - 2, height: p.height - 2 };
      out.push(
        this.rect("told-ground", ground, p.width / 6 - 1),
        this.#thing(told.shown, told.box, "thing told"),
      );
    }
    if (l.trial !== null) {
      for (const thing of l.trial.things) {
        out.push(this.#group(letteredFigures(thing.look, thing.letter), thing.box, "thing"));
      }
      out.push(...buttonWords(l.trial, this.lang).map((d) => this.figure(d)));
    }
    if (l.rows !== null) {
      for (const item of drawnItems(scene, l.rows, rowsHeld as RowsHeld)) {
        out.push(this.#group(rowFigures(item.shown), item.box, `thing ${item.look}`.trim()));
      }
      const told =
        showing === undefined ? [] : shownItems(scene, l.rows, rowsHeld as RowsHeld, showing);
      for (const item of told) {
        out.push(
          this.rect("told-ground", item.box),
          this.#group(rowFigures(item.shown), item.box, `thing value ${item.look}`.trim()),
        );
      }
      out.push(
        ...[
          ...rowStrokes(scene, l.rows, rowsHeld as RowsHeld),
          ...rowNotes(l.rows, rowsHeld as RowsHeld, this.lang),
          ...sumWords(l.rows, this.lang),
          ...togetherNote(l.rows, rowsHeld as RowsHeld, this.lang),
        ].map((d) => this.figure(d)),
      );
    }
    for (const option of l.options) out.push(...option.lines.map((drawn) => this.figure(drawn)));
    out.push(
      ...this.marked(marks, partBoxes(scene, l, this.lang), (mark, box) =>
        markBox(mark.id, box, mark.kind, scene.join || l.trial !== null),
      ),
    );
    return { label, keys, figures: out };
  }

  // The panel's name and what its keys do, by what the scene lays.
  #told(scene: Scene, l: Layout): readonly [string, string] {
    const w = said(this.lang);
    if (l.trial !== null) return [w.trial, w.trialKeys];
    if (l.rows !== null) {
      if (scene.joinLess) return [w.rows, w.lessKeys];
      if (scene.joinShare) return [w.rows, w.shareKeys];
      return [w.rows, scene.join ? w.joinKeys : w.rowKeys];
    }
    if (weighing(scene)) return [w.panel, w.weighKeys];
    return [w.panel, scene.box.length > 0 ? w.numberKeys : w.keys];
  }

  // A thing drawn in its square of 100 scaled to its box.
  #thing(shown: Shown, box: Box, className = "thing"): SVGElement {
    return this.#group(shownFigures(shown), box, className);
  }

  // Figures of a square of 100 scaled to a box's height: a number's may be wider.
  #group(figures: readonly Drawn[], box: Box, className: string): SVGElement {
    const g = this.el("g", className, {
      transform: placedAt({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, box.height),
    });
    g.append(...figures.map((drawn) => this.figure(drawn)));
    return g;
  }
}
