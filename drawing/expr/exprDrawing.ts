// The panel of expr as SVG in the widget's document: the chain with its tiles, boxes and arrows, the
// turned row, and the row of options with its cards; what the state writes on the places — a card
// put there, a supposition's numbers faded, the "?" asked —; the part a supposition breaks at, the
// card chosen and the place chosen, marked over the panel; the learner's taps and keys as moves; the
// marks of a lesson's step, the tutor's highlights and the keys' cursor; and the solver's showings
// — the run, the machine turned round and the answer. What lies where and what a touch means is
// worked out in layout.ts, gesture.ts, showing.ts and answer.ts; the document, its touch, keys and
// camera are the panel's every kind shares, panelDrawing.ts; this module lays what is the kind's
// own.
import type { Move, Scene, State } from "../../kinds/expr/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import { hiddenOf, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import {
  joined,
  laidTurned,
  type Showing,
  type Showings,
  showingMarks,
  shownOn,
} from "./answer.js";
import { refusesTap, type Target, tapOn, targets } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { heldOf, inPanel, markBox, panelMarks, partBoxes, shownParts, written } from "./showing.js";
import { said, tapSaid } from "./text.js";

type Seen = View<Scene, State, Move>;

/** The place to fill chosen, by its part. */
type Chosen = string;

export class ExprDrawing
  extends ShowingPanelDrawing<Scene, State, Move, Layout, Target, Chosen, Showing>
  implements Showings
{
  /** The parts the lesson's step hid when the showings were last kept, by their IDs. */
  #hidden = "";

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "expr", joined);
  }

  // A turned box or a card a lesson's step hides keeps its room.
  protected laidOut(scene: Scene, width: number, hidden: readonly string[]): Layout {
    return layout(scene, width, hidden, this.lang, this.view?.lesson === undefined);
  }

  // A card a place does not take is told on the line under the panel, whose room a scene of such
  // cards keeps.
  protected override refuses(scene: Scene): boolean {
    return refusesTap(scene);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return shownParts(view.scene, view.state, l, this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(view.scene, l);
  }

  // A new scene takes the tutor's showings away, and so does a step that hides or shows a part: a
  // turned machine shown in the room while the step hid the turned boxes would else be written in
  // them once the next step shows them, the answer of that step before the learner's first tap.
  protected turned(scene: boolean): void {
    // In any order: the same parts hidden are no change.
    const hidden =
      this.view === undefined
        ? ""
        : [...hiddenOf(this.view)].sort((a, b) => a.localeCompare(b)).join(" ");
    if (scene || hidden !== this.#hidden) this.unshown();
    this.#hidden = hidden;
  }

  // The labels are the interface's, and so are the words of a box that doubles or halves, which
  // the layout writes: the panel is laid anew, every box where it was, since a box is as wide as
  // the longest word of either language. A refusal told in the language before goes.
  protected override spoken(): void {
    this.relay();
    this.owed = true;
    this.refuse("");
  }

  // A tap on a target: its move played, or the place it chooses and what the panel says of it — on
  // the line under the panel too, where the place or the rules refused it.
  protected entered(view: Seen, l: Layout, target: Target): void {
    const next = tapOn(view.scene, target, this.chosen ?? null);
    this.chosen = next.place ?? undefined;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    const label = this.shown(view, l).find((p) => p.id === next.place)?.label ?? "";
    const refused = taken?.ok === false || next.said === "number" || next.said === "op";
    this.tell(tapSaid(next, label, taken?.ok ?? true, this.lang), refused);
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const scene = view.scene;
    const held = heldOf(scene, view.state);
    const showing = this.showing(view);
    const place = this.chosen ?? null;
    const marks = [
      ...showingMarks(scene, showing, held.filled, place),
      ...panelMarks(held, place, view.lesson, this.highlights, cursor),
    ];
    const out: SVGElement[] = l.figures.map((drawn) => this.figure(drawn));
    out.push(
      ...[
        ...laidTurned(scene, l, showing),
        ...written(scene, held, l, shownOn(scene, showing)),
      ].map((drawn) => this.figure(drawn)),
      ...this.marked(marks, partBoxes(scene, l, this.lang), (mark, box) =>
        inPanel(markBox(mark.id, box, mark.kind), l),
      ),
    );
    return { label: w.panel, keys: w.keys, figures: out };
  }
}
