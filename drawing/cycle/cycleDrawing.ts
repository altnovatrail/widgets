// The panel of cycle as SVG in the widget's document: a dial's rows of clocks, each face with its
// hours, its label and, under a clock that turns, its two buttons; the state over them — the clock
// chosen ringed, a turned clock's start faded and its hops numbered, the hands as each clock shows
// now —; the marks over them — a lesson's parts and its next tap, the tutor's highlights and the
// keys' cursor —; the learner's taps and keys as moves; and, under the panel, the line that says
// why the rules refused a tap. A hop moves the hands an hour at a time. What lies where, what a
// touch means and how the hands run are worked out in layout.ts, showing.ts, gesture.ts and
// marks.ts; the document, its touch, keys, camera and frames are the panel's every kind shares,
// panelDrawing.ts; this module lays what is the kind's own. A scene of the wheel, of a month's page
// or of a strip lays a bare panel until its own.
import { handPart } from "../../kinds/cycle/dial.js";
import type { Move, Scene, State } from "../../kinds/cycle/kind.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type Laid, PanelDrawing } from "../panelDrawing.js";
import { type Target, tapSaid, targets } from "./gesture.js";
import { type Layout, layout, onDial, unlaid } from "./layout.js";
import { markFigures, panelMarks } from "./marks.js";
import { type Held, heldOf, motionOf, movingAt, shownParts, stateLaid } from "./showing.js";
import { refusal, said } from "./text.js";

type Seen = View<Scene, State, Move>;

/** What a view holds of a dial's state; nothing on a scene the dial does not lay. */
const heldIn = (view: Seen): Held | undefined =>
  onDial(view.scene) ? heldOf(view.scene, view.state) : undefined;

export class CycleDrawing extends PanelDrawing<Scene, State, Move, Layout, Target> {
  /** The state the running motion starts from, as the view before held it. */
  #from?: Held;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "cycle");
  }

  protected laidOut(scene: Scene, width: number): Layout {
    return onDial(scene) ? layout(scene, width) : unlaid(width);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const held = heldIn(view);
    return held === undefined ? [] : shownParts(l, held, this.lang);
  }

  protected reach(_view: Seen, l: Layout): readonly Target[] {
    return targets(l);
  }

  // Only a clock that turns refuses a tap, one turned a whole turn from its start.
  protected override refuses(scene: Scene): boolean {
    return onDial(scene) && scene.turning !== null;
  }

  // A hop of each hour a clock turned, from where the view before stood.
  protected override motion(before: Seen, view: Seen, _change: Change<Move>): number {
    const from = heldIn(before);
    const to = heldIn(view);
    this.#from = from;
    return from === undefined || to === undefined ? 0 : motionOf(from, to);
  }

  protected turned(_scene: boolean, _state: boolean): void {
    // Nothing of its own: the panel holds nothing chosen, and the layout no state.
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
    if (refused !== undefined) this.refuse(refusal(refused, this.lang));
    const view = this.view;
    const l = this.layout;
    const parts = view === undefined || l === undefined ? [] : this.shown(view, l);
    this.say(tapSaid(target, parts, refused, this.lang));
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const held = heldIn(view);
    const laid = held === undefined ? [] : this.#laid(l, held);
    const marks = panelMarks(view.lesson, this.highlights, cursor);
    return {
      label: w.panel,
      keys: w.keys,
      figures: [
        ...[...l.figures, ...laid].map((drawn) => this.figure(drawn)),
        ...markFigures(marks, this.#marked(view, l), l).map((drawn) => this.figure(drawn)),
      ],
    };
  }

  // The parts a mark is laid on: while a hop runs the hands stand between two hours, so a mark on
  // a hand waits for it to land.
  #marked(view: Seen, l: Layout): readonly StagePart[] {
    const parts = this.shown(view, l);
    if (this.moving === undefined) return parts;
    const hands = new Set(
      l.clocks.flatMap((c) => [handPart(c.clock.id, "short"), handPart(c.clock.id, "long")]),
    );
    return parts.filter((part) => !hands.has(part.id));
  }

  // What the state lays, or, while a hop runs, the frame of its motion now.
  #laid(l: Layout, held: Held): Drawn[] {
    const share = this.moving;
    if (share === undefined || this.#from === undefined) return stateLaid(l, held);
    const { held: now, turn } = movingAt(this.#from, held, share);
    return stateLaid(l, now, turn);
  }
}
