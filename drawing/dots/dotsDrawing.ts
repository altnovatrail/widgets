// The panel of dots as SVG in the widget's document: a drawing of lines, or of squared paper, with
// the pieces a state shades under its lines, or the pegs of a lattice with its bands and what the
// bands checked lay; Pip's box of numbers with its caption; the line of copies; the line of figures
// the tutor shows under it, and the answer framed or ringed; the marks over them — the number
// chosen, a lesson's parts and its next tap, the tutor's highlights and the keys' cursor —; the
// learner's taps and keys as moves; and, under the panel, the line that says why the rules refused
// a tap. What lies where and what a touch means is worked out in layout.ts, lattice.ts, copies.ts,
// checked.ts, showing.ts, shown.ts, gesture.ts and marks.ts; the document, its touch, keys, camera
// and the showings kept by their version are the panel's every kind shares, panelDrawing.ts; this
// module lays what is the kind's own. No state and no showing moves a part: a copy kept past a full
// line starts another under it, the figures shown lie under all, and the panel asks the height it
// then takes.
import type { Move, Scene, State } from "../../kinds/dots/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { holds, type Target, tapSaid, targets } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { markFigures, panelMarks } from "./marks.js";
import { heldOf, shownParts, sized, stateLaid } from "./showing.js";
import { joined, type Showing, type ShownLaid, shownLaid } from "./shown.js";
import { refusal, said } from "./text.js";

type Seen = View<Scene, State, Move>;

export class DotsDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  Layout,
  Target,
  never,
  Showing
> {
  /** The line under the panel that says why the rules refused a tap, until the next state. */
  readonly #bar: HTMLElement;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "dots", joined);
    this.#bar = doc.createElement("p");
    this.#bar.className = "bar-said";
  }

  // The line lies under the panel, so a refusal said moves no part.
  protected override below(): readonly HTMLElement[] {
    return [this.#bar];
  }

  // The panel laid for the view's state and the tutor's showing where the scene is the view's: its
  // copies may take more than one line, and the figures shown a line of their own.
  protected laidOut(scene: Scene, width: number): Layout {
    const l = layout(scene, width);
    const view = this.view;
    return view?.scene === scene ? sized(l, scene, view.state, this.showing(view)) : l;
  }

  /** What the tutor's showing of the view's version lays under a state laid to a height. */
  #told(view: Seen, l: Layout, height: number): ShownLaid | undefined {
    const showing = this.showing(view);
    return showing === undefined ? undefined : shownLaid(l, height, showing);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const held = heldOf(view.scene, view.state);
    const laid = stateLaid(l, held);
    return shownParts(l, held, laid, this.lang, this.#told(view, l, laid.height));
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(view.scene, l, stateLaid(l, heldOf(view.scene, view.state)).copies);
  }

  // A piece or a band takes a touch within its shape, not its box.
  protected override holds(target: Target, p: Point): boolean {
    return holds(target, p);
  }

  // A new scene takes the tutor's showings away whatever its version: two scenes that start alike
  // lay one state, and the first one's figures are not the second's. A new scene or state takes a
  // refusal's line away.
  protected turned(scene: boolean, state: boolean): void {
    if (scene) this.unshown();
    if (scene || state) this.#bar.textContent = "";
  }

  // The panel is laid at the height its state's copies and the tutor's figures take, so a new
  // state, a showing laid and one let go grow the layout or bring it back before it is laid.
  protected override lay(): void {
    const view = this.view;
    if (view !== undefined && this.layout !== undefined) {
      this.layout = sized(this.layout, view.scene, view.state, this.showing(view));
    }
    super.lay();
  }

  // A showing adds a part and says the answer on others, and clear takes them away: the shell is
  // owed word of the parts.
  override shows(showing: Showing, version: number): void {
    this.owed = true;
    super.shows(showing, version);
  }

  override clear(): void {
    const view = this.view;
    if (view !== undefined && this.showing(view) !== undefined) this.owed = true;
    super.clear();
  }

  // The parts' labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // A tap's move played — the panel holds nothing chosen: every tap is a move —, and what the panel
  // says of it: why, on the line under the panel too, where the rules refused it.
  protected entered(_view: Seen, _l: Layout, target: Target): void {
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
    const told = this.#told(view, l, laid.height);
    const marks = panelMarks(held, told?.marks ?? [], view.lesson, this.highlights, cursor);
    const parts = shownParts(l, held, laid, this.lang, told);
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
        ...(told?.figures ?? []).map((drawn) => this.figure(drawn)),
        ...laid.checks.figures.map((drawn) => this.figure(drawn)),
        ...laid.checks.steps.map((steps) => this.roomed(steps.words, steps.room)),
        ...markFigures(marks, parts, l, l.height).map((drawn) => this.figure(drawn)),
      ],
    };
  }
}
