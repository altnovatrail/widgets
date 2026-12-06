// The panel of solids as SVG in the widget's document: the building in depth or the dice, the views
// and the plan beside them, and Pip's box; what the state paints — the eye, the squares painted, the
// cubes put on, the numbers written, a supposition's dots and rings —; the thing chosen and the
// marks of a lesson's step, the tutor's highlights and the keys' cursor over the panel; the
// solver's showings the tutor asks for, until another version is laid; the learner's taps and
// keys as moves. Where each figure lies, what the state paints and what a touch means is worked
// out in layout.ts, showing.ts, answer.ts and gesture.ts; the document, its touch, keys and camera
// are the panel's every kind shares, panelDrawing.ts; this module lays what is the kind's own.
import type { Move, Scene, State } from "../../kinds/solids/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { joined, markBox, type Showing, type Showings, showingMarks } from "./answer.js";
import { hit, type Tap, tap, tapOn, targets } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { inPanel, panelMarks, type Shown, shown } from "./showing.js";
import { said, tapSaid } from "./text.js";

type Seen = View<Scene, State, Move>;

export class SolidsDrawing
  extends ShowingPanelDrawing<Scene, State, Move, Layout, Showing>
  implements Showings
{
  /** The square of the plan chosen, by its tower's part, until a new state or a tap lets it go. */
  #square: string | null = null;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "solids", joined);
  }

  // The labels and the words of the box are the interface's: the panel is laid in the language.
  protected laidOut(scene: Scene, width: number): Layout {
    return layout(scene, width, this.lang);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return this.#shown(view, l).parts;
  }

  protected reach(view: Seen, l: Layout): readonly string[] {
    return targets(view.scene, l).map((t) => t.id);
  }

  // A new scene, and every new state — the tap that wrote on the square, an undo, the tutor's
  // move —, lets the square chosen go, and the solver's showing, which lies over the state.
  protected turned(_scene: boolean, state: boolean): void {
    if (!state) return;
    this.#square = null;
    this.unshown();
  }

  protected override spoken(): void {
    this.relay();
    this.owed = true;
  }

  protected tapped(view: Seen, l: Layout, from: Point, to: Point): void {
    this.focusOn(hit(view.scene, l, to)?.id);
    this.#tap(tap(view.scene, l, from, to, this.#square));
  }

  protected entered(view: Seen, l: Layout, focus: number): void {
    const target = targets(view.scene, l)[focus];
    if (target !== undefined) this.#tap(tapOn(view.scene, target, this.#square));
  }

  protected escaped(): boolean {
    if (this.#square === null) return false;
    this.#tap({ square: null });
    return true;
  }

  // What the panel lays for a view, the square chosen and the solver's showing with it: a showing
  // made for another version than the one laid shows nothing of the state on screen.
  #shown(view: Seen, l: Layout): Shown {
    return shown(view.scene, view.state, l, this.lang, this.#square, this.showing(view));
  }

  // A tap on a target: its move played, or the square it chooses and what the panel says of it.
  #tap(next: Tap | undefined): void {
    if (next === undefined || this.view === undefined) return;
    // The square chosen is in its part's look, so the host is told the parts again.
    if (next.square !== this.#square) this.owed = true;
    this.#square = next.square;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    const view = this.view;
    const l = this.layout;
    const parts = l === undefined ? [] : this.#shown(view, l).parts;
    const label = parts.find((p) => p.id === `plan-${next.square ?? ""}`)?.label ?? "";
    const refused = taken === undefined || taken.ok ? null : taken.reason;
    this.say(tapSaid(next, label, refused, this.lang));
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const now = this.#shown(view, l);
    const showing = this.showing(view);
    const marks = [
      ...(showing === undefined ? [] : showingMarks(showing)),
      ...panelMarks(view.state, view.lesson, this.highlights, cursor),
    ];
    const boxes = new Map(now.parts.map((p) => [p.id, p.box] as const));
    return {
      label: w.panel,
      keys: w.keys,
      figures: [
        ...now.figures.map((drawn) => this.figure(drawn)),
        ...this.marked(marks, boxes, (mark, box) => inPanel(markBox(mark.id, box, mark.kind), l)),
      ],
    };
  }
}
