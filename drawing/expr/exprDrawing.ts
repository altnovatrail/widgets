// The panel of expr as SVG in the widget's document: the chain with its tiles, boxes and arrows, the
// turned row, and Pip's box with its caption and cards; what the state writes on the places — a card
// put there, a supposition's numbers faded, the "?" asked —; the part a supposition breaks at, the
// card chosen and the place chosen, marked over the panel; the learner's taps and keys as moves; the
// marks of a lesson's step, the tutor's highlights and the keys' cursor; and the solver's showings
// — the run, the machine turned round and the answer. What lies where and what a touch means is
// worked out in layout.ts, gesture.ts, showing.ts and answer.ts; the document, its touch, keys and
// camera are the panel's every kind shares, panelDrawing.ts; this module lays what is the kind's
// own.
import type { Move, Scene, State } from "../../kinds/expr/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import { LABEL } from "../line/layout.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import {
  joined,
  laidTurned,
  type Showing,
  type Showings,
  showingMarks,
  shownOn,
} from "./answer.js";
import { hit, type Tap, tap, tapOn, targets } from "./gesture.js";
import { captionOf, type Layout, layout } from "./layout.js";
import { heldOf, inPanel, markBox, panelMarks, partBoxes, shownParts, written } from "./showing.js";
import { said, tapSaid } from "./text.js";

type Seen = View<Scene, State, Move>;

export class ExprDrawing
  extends ShowingPanelDrawing<Scene, State, Move, Layout, Showing>
  implements Showings
{
  /** The place to fill chosen, by its part, until a new state or a tap lets it go. */
  #place: string | null = null;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "expr", joined);
  }

  protected laidOut(scene: Scene, width: number): Layout {
    return layout(scene, width);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return shownParts(view.scene, view.state, l, this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly string[] {
    return targets(view.scene, l).map((t) => t.id);
  }

  // A new scene, and every new state — the tap that filled the place, an undo, the tutor's move —,
  // lets the place chosen go.
  protected turned(scene: boolean, state: boolean): void {
    if (state) this.#place = null;
    if (scene) this.unshown();
  }

  // The labels and the caption are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  protected tapped(view: Seen, l: Layout, from: Point, to: Point): void {
    this.focusOn(hit(view.scene, l, to)?.id);
    this.#tap(view, l, tap(view.scene, l, from, to, this.#place));
  }

  protected entered(view: Seen, l: Layout, focus: number): void {
    const target = targets(view.scene, l)[focus];
    if (target !== undefined) this.#tap(view, l, tapOn(view.scene, target, this.#place));
  }

  protected escaped(): boolean {
    const view = this.view;
    const l = this.layout;
    if (this.#place === null || view === undefined || l === undefined) return false;
    this.#tap(view, l, { place: null });
    return true;
  }

  // A tap on a target: its move played, or the place it chooses and what the panel says of it.
  #tap(view: Seen, l: Layout, next: Tap | undefined): void {
    if (next === undefined) return;
    this.#place = next.place;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    const label = this.shown(view, l).find((p) => p.id === next.place)?.label ?? "";
    this.say(tapSaid(next, label, taken?.ok ?? true, this.lang));
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const scene = view.scene;
    const held = heldOf(scene, view.state);
    const showing = this.showing(view);
    const marks = [
      ...showingMarks(scene, showing, held.filled, this.#place),
      ...panelMarks(held, this.#place, view.lesson, this.highlights, cursor),
    ];
    const out: SVGElement[] = l.figures.map((drawn) => this.figure(drawn));
    const caption = captionOf(l);
    if (caption !== null) {
      const text = this.el("text", "caption", {
        x: String(caption.x),
        y: String(caption.y),
        "font-size": String(LABEL),
        "text-anchor": caption.anchor,
        "dominant-baseline": "central",
      });
      text.textContent = w.pip;
      out.push(text);
    }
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
