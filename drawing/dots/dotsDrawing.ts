// The panel of dots as SVG in the widget's document: a drawing of lines, or of squared paper, with
// the pieces a state shades under its lines; Pip's box of numbers with its caption; the line of
// copies; the marks over them — the number chosen, a lesson's parts and its next tap, the tutor's
// highlights and the keys' cursor —; the learner's taps and keys as moves; and, under the panel,
// the line that says why the rules refused a tap. What lies where and what a touch means is worked
// out in layout.ts, copies.ts, showing.ts, gesture.ts and marks.ts; the document, its touch, keys
// and camera are the panel's every kind shares, panelDrawing.ts; this module lays what is the
// kind's own. No state moves a part: a copy kept past a full line starts another under it, and the
// panel asks the height it then takes.
import type { Move, Scene, State } from "../../kinds/dots/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import type { StagePart } from "../panel.js";
import { type Laid, PanelDrawing } from "../panelDrawing.js";
import { type Target, tap, tapSaid, targets } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { markFigures, panelMarks } from "./marks.js";
import { heldOf, shownParts, sized, stateLaid } from "./showing.js";
import { refusal, said } from "./text.js";

type Seen = View<Scene, State, Move>;

export class DotsDrawing extends PanelDrawing<Scene, State, Move, Layout> {
  /** The line under the panel that says why the rules refused a tap, until the next state. */
  readonly #bar: HTMLElement;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "dots");
    this.#bar = doc.createElement("p");
    this.#bar.className = "bar-said";
  }

  // The line lies under the panel, so a refusal said moves no part.
  protected override below(): readonly HTMLElement[] {
    return [this.#bar];
  }

  // The panel laid for the view's state where the scene is the view's: its copies may take more
  // than one line.
  protected laidOut(scene: Scene, width: number): Layout {
    const l = layout(scene, width);
    const view = this.view;
    return view?.scene === scene ? sized(l, scene, view.state) : l;
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const held = heldOf(view.scene, view.state);
    return shownParts(l, held, stateLaid(l, held), this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly string[] {
    return this.#targets(view, l).map((t) => t.id);
  }

  #targets(view: Seen, l: Layout): readonly Target[] {
    return targets(view.scene, l, stateLaid(l, heldOf(view.scene, view.state)).copies);
  }

  // A new state lays the panel at the height its copies take and takes a refusal's line away; a
  // new scene is laid anew already.
  protected turned(scene: boolean, state: boolean): void {
    const view = this.view;
    if (!scene && state && view !== undefined && this.layout !== undefined) {
      this.layout = sized(this.layout, view.scene, view.state);
    }
    if (scene || state) this.#bar.textContent = "";
  }

  // The parts' labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // The keys' cursor goes where a tap landed, and stays where a touch was none.
  protected tapped(view: Seen, l: Layout, from: Point, to: Point): void {
    const target = tap(this.#targets(view, l), from, to);
    if (target === undefined) return;
    this.focusOn(target.id);
    this.#tap(target);
  }

  protected entered(view: Seen, l: Layout, focus: number): void {
    const target = this.#targets(view, l)[focus];
    if (target !== undefined) this.#tap(target);
  }

  // The panel holds nothing chosen: every tap is a move.
  protected escaped(): boolean {
    return false;
  }

  // A tap's move played, and what the panel says of it: why, on the line under the panel too,
  // where the rules refused it.
  #tap(target: Target): void {
    const taken = this.surface.play(target.move);
    const refused = taken.ok ? undefined : taken.reason;
    this.#bar.textContent = refused === undefined ? "" : refusal(refused, this.lang);
    const view = this.view;
    const l = this.layout;
    const parts = view === undefined || l === undefined ? [] : this.shown(view, l);
    this.say(tapSaid(target, parts, refused, this.lang));
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const held = heldOf(view.scene, view.state);
    const laid = stateLaid(l, held);
    const marks = panelMarks(held, view.lesson, this.highlights, cursor);
    const parts = shownParts(l, held, laid, this.lang);
    // Only the copies refuse a tap: a scene that keeps none keeps no room for the line.
    this.#bar.hidden = !view.scene.plays.has("keep");
    return {
      label: w.panel,
      keys: w.keys,
      figures: [
        ...[...laid.shaded, ...l.figures].map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        ...(l.box === null ? [] : [this.caption("caption", l.box.caption, w.pip)]),
        ...(laid.copies?.figures ?? []).map((drawn) => this.figure(drawn)),
        ...markFigures(marks, parts, l, laid.height).map((drawn) => this.figure(drawn)),
      ],
    };
  }
}
