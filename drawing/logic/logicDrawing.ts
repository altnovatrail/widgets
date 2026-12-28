// The panel of logic as SVG in the widget's document: the row of places, the table, the line of
// pairs and the row of options, the scene's own words each kept to its room; what the state
// lays over them — a member a fill put in a slot, a supposition's pairs and what follows from them
// faded, the bar's line —; the parts a supposition breaks, the item chosen and the slot chosen,
// marked over the panel; the learner's taps and keys as moves, and what a tap that plays nothing
// says, on a line under the panel; the tellers, their sentences and the table of their cases, with
// the signs a case gives them; the marks of a lesson's step, the
// tutor's highlights and the keys' cursor; and the solver's showings — a step of the derivation
// with its line under the panel, and the answer. What lies where and what a touch means is worked
// out in layout.ts, picture.ts, gesture.ts, showing.ts and told.ts; the document, its touch, keys
// and camera are the panel's every kind shares, panelDrawing.ts; this module lays what is the
// kind's own. No state and no showing moves a part: a step's line stands under the row of options, and the
// panel asks its height while it stands.
import { chosenOf, type Move, type Scene, type State } from "../../kinds/logic/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Box } from "../frame.js";
import { words } from "../line/shapes.js";
import { inPanel, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import type { Mark } from "../solver.js";
import { saysUnder, type Target, tapOn, targets } from "./gesture.js";
import { type Layout, layout, slotPart, type Written } from "./layout.js";
import { heldOf, markBox, panelMarks, rowPieces, shownParts, stateLaid } from "./showing.js";
import { pickedHeard, said, tapSaid } from "./text.js";
import { latest, type Showing, type Showings, toldLaid } from "./told.js";

type Seen = View<Scene, State, Move>;

/** The slot chosen, by the member it stands for. */
type Chosen = string;

export class LogicDrawing
  extends ShowingPanelDrawing<Scene, State, Move, Layout, Target, Chosen, Showing>
  implements Showings
{
  /** The line of a step the tutor shows, said under the panel. */
  readonly #line: HTMLElement;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "logic", latest);
    this.#line = doc.createElement("p");
    this.#line.className = "solver";
    this.#line.hidden = true;
  }

  // The step's line lies under the row of options, so it moves no part.
  protected override below(): readonly HTMLElement[] {
    return [this.#line];
  }

  // A lesson's step may hide the row of options or its items.
  protected laidOut(scene: Scene, width: number, hidden: readonly string[]): Layout {
    return layout(scene, width, hidden);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return shownParts(view.scene, view.state, l, this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(view.scene, l);
  }

  // A new scene takes the tutor's showings away, whatever its version.
  protected turned(scene: boolean): void {
    if (scene) this.unshown();
  }

  // The labels and the bar's line are the interface's; the boxes stay where they were.
  // What the line under the panel said, in the language before, goes.
  protected override spoken(): void {
    this.owed = true;
    this.refuse("");
  }

  // A tap on a target: its move played, or the slot it chooses, and what the panel says of it on
  // the line under it; a screen reader hears the slot chosen named before the words.
  protected entered(view: Seen, l: Layout, target: Target): void {
    const next = tapOn(view.scene, target, this.chosen ?? null, chosenOf(view.scene, view.state));
    this.chosen = next.slot ?? undefined;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    const line = tapSaid(next, view.scene.boxGroup, taken?.ok ?? true, this.lang);
    this.refuse(line);
    if (next.said === "picked") {
      const chosen = slotPart(next.slot ?? "");
      const label = this.shown(view, l).find((p) => p.id === chosen)?.label ?? "";
      this.say(pickedHeard(label, line));
    }
    this.lay();
  }

  // A first-grader who taps where nothing happens sees why, under the row of options.
  protected override refuses(scene: Scene): boolean {
    return saysUnder(scene);
  }

  // Words of the scene's own, or the bar's line, centred on their point and kept to their room.
  #written(w: Written): SVGElement {
    if (w.start === true) {
      const left = words(`${w.look} start`, w.at.x - w.room / 2, w.at.y, w.size, w.text);
      return this.roomed(left, w.room);
    }
    return this.roomed(words(w.look, w.at.x, w.at.y, w.size, w.text), w.room);
  }

  // The marks round their parts, on each stretch of a row that runs through tables in bands.
  #marks(marks: readonly Mark[], boxes: ReadonlyMap<string, Box>, l: Layout): SVGElement[] {
    const pieces = rowPieces(l);
    return marks.flatMap((mark) => {
      const round = (_: Mark, box: Box) => inPanel(markBox(mark.id, box, mark.kind), l);
      const stretches = pieces.get(mark.id);
      if (stretches === undefined) return this.marked([mark], boxes, round);
      return stretches.flatMap((box) => this.marked([mark], new Map([[mark.id, box]]), round));
    });
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const scene = view.scene;
    const showing = this.showing(view);
    const state = heldOf(scene, view.state);
    // The solver's cases stand in place of the case supposed: a sentence has one sign.
    const held = showing?.truth === undefined ? state : { ...state, tried: null };
    const told = toldLaid(scene, held, l, showing, this.lang);
    const over = stateLaid(scene, held, l, this.lang, told.covered);
    const marks = [
      ...told.marks,
      ...panelMarks(scene, held, l, this.chosen ?? null, view.lesson, this.highlights, cursor),
    ];
    this.#line.textContent = told.line ?? "";
    this.#line.hidden = told.line === null;
    return {
      label: scene.truth === null ? w.panel : w.tellers,
      keys: targets(scene, l).some((t) => "slot" in t) ? w.fillKeys : w.keys,
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        ...l.written.map((written) => this.#written(written)),
        ...over.figures.map((drawn) => this.figure(drawn)),
        ...over.stamps.map((stamp) => this.stamp(stamp)),
        ...over.written.map((written) => this.#written(written)),
        ...told.stamps.map((stamp) => this.stamp(stamp)),
        ...told.written.map((written) => this.#written(written)),
        ...told.figures.map((drawn) => this.figure(drawn)),
        ...this.#marks(marks, this.boxes(view, l), l),
      ],
    };
  }
}
