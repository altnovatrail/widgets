// The panel of cycle as SVG in the widget's document, in the mode of its scene. A dial: its rows of
// clocks, each face with its hours, its label and, under a clock that turns, its two buttons; the
// state over them — the clock chosen ringed, a turned clock's start faded and its hops numbered,
// the hands as each clock shows now. A wheel of days: the days round a ring, the sheets, the
// buttons and the strip's room; the state over them — the day chosen ringed, Pip's peg, its start
// faded, the hops numbered from today and the strip of the days counted. Over either the marks —
// a lesson's parts and its next tap, the tutor's highlights and the keys' cursor —; on a dial the
// solver's showings the tutor asks, the way and the answer; the learner's taps and keys as moves;
// and, under the panel, the line that says why the rules refused a tap. A hop moves the hands an
// hour at a time, or the peg a day, or a week once round. What lies where, what a touch means, how
// a hop runs and what a showing lays are worked out in layout.ts, showing.ts, shown.ts, wheel.ts,
// wheelShowing.ts, gesture.ts and marks.ts; the document, its touch, keys, camera, frames and the
// showings kept by their version are the panel's every kind shares, panelDrawing.ts; this module
// lays what is the kind's own. A scene of a month's page or of a strip lays a bare panel until its
// own.
import { handPart } from "../../kinds/cycle/dial.js";
import { type Move, onWheel, type Scene, type State } from "../../kinds/cycle/kind.js";
import { pegPart } from "../../kinds/cycle/wheel.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { type Target, tapSaid, targets, wheelTargets } from "./gesture.js";
import { type Layout, layout, onDial, unlaid } from "./layout.js";
import { markFigures, panelMarks, wheelMarkFigures } from "./marks.js";
import { type Held, heldOf, motionOf, movingAt, shownParts, stateLaid } from "./showing.js";
import { joined, type Showing, shownLaid, shownSaid } from "./shown.js";
import { said, wheelSaid } from "./text.js";
import { laysWheel, type PanelLayout, type WheelLayout, wheelLayout } from "./wheel.js";
import {
  type WheelHeld,
  wheelHeldOf,
  wheelLaid,
  wheelMotionOf,
  wheelMovingAt,
  wheelShownParts,
} from "./wheelShowing.js";

type Seen = View<Scene, State, Move>;

/** What a view holds of a dial's state; nothing on a scene the dial does not lay. */
const heldIn = (view: Seen): Held | undefined =>
  onDial(view.scene) ? heldOf(view.scene, view.state) : undefined;

/** A wheel's scene with the panel laid for it; none on a scene of another mode. */
type OnWheel = { readonly scene: WheelScene; readonly l: WheelLayout };

const wheelIn = (view: Seen, l: PanelLayout): OnWheel | undefined =>
  onWheel(view.scene) && laysWheel(l) ? { scene: view.scene, l } : undefined;

export class CycleDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  PanelLayout,
  Target,
  never,
  Showing
> {
  /** The state the running motion starts from, as the view before held it: a dial's or a wheel's. */
  #from?: Held;
  #fromWheel?: WheelHeld;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "cycle", joined);
  }

  protected laidOut(scene: Scene, width: number): PanelLayout {
    if (onWheel(scene)) return wheelLayout(scene, width);
    return onDial(scene) ? layout(scene, width) : unlaid(width);
  }

  protected shown(view: Seen, l: PanelLayout): readonly StagePart[] {
    const w = wheelIn(view, l);
    if (w !== undefined) {
      return wheelShownParts(w.scene, w.l, wheelHeldOf(w.scene, view.state), this.lang);
    }
    const held = heldIn(view);
    if (held === undefined || laysWheel(l)) return [];
    const parts = shownParts(l, held, this.lang);
    const showing = this.showing(view);
    return showing === undefined ? parts : shownSaid(parts, showing, this.lang);
  }

  protected reach(view: Seen, l: PanelLayout): readonly Target[] {
    const w = wheelIn(view, l);
    if (w !== undefined) return wheelTargets(w.scene, w.l);
    return laysWheel(l) ? [] : targets(l);
  }

  // A clock that turns refuses a hop past a whole turn from its start; the peg one past twenty
  // days from its start.
  protected override refuses(scene: Scene): boolean {
    if (onWheel(scene)) return scene.hop !== null;
    return onDial(scene) && scene.turning !== null;
  }

  // A hop of each hour a clock turned, or of each leg the peg runs, from where the view before
  // stood.
  protected override motion(before: Seen, view: Seen, _change: Change<Move>): number {
    const { scene } = view;
    if (onWheel(scene)) {
      const from = wheelHeldOf(scene, before.state);
      this.#fromWheel = from;
      return wheelMotionOf(from, wheelHeldOf(scene, view.state));
    }
    const from = heldIn(before);
    const to = heldIn(view);
    this.#from = from;
    return from === undefined || to === undefined ? 0 : motionOf(from, to);
  }

  // A new scene takes the tutor's showings away whatever its version: two scenes that start alike
  // lay one state, and the first one's way is not the second's. The panel holds nothing chosen, and
  // the layout no state.
  protected turned(scene: boolean, _state: boolean): void {
    if (scene) this.unshown();
  }

  // The parts' labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // A showing says the way and the answer on the parts under it, and clear takes the words away:
  // the shell is owed word of the parts.
  override shows(showing: Showing, version: number): void {
    this.owed = true;
    super.shows(showing, version);
  }

  override clear(): void {
    const view = this.view;
    if (view !== undefined && this.showing(view) !== undefined) this.owed = true;
    super.clear();
  }

  // A tap's move played — the panel holds nothing chosen: every tap is a move —, and what the panel
  // says of it: why, on the line under the panel too, where the rules refused it.
  protected entered(_view: Seen, _l: PanelLayout, target: Target): void {
    const taken = this.surface.play(target.move);
    const refused = taken.ok ? undefined : taken.reason;
    const view = this.view;
    const l = this.layout;
    const parts = view === undefined || l === undefined ? [] : this.shown(view, l);
    const words = tapSaid(target, parts, refused, this.lang);
    if (refused === undefined) this.say(words);
    else this.refuse(words);
    this.lay();
  }

  protected draw(view: Seen, l: PanelLayout, cursor: string | undefined): Laid {
    const w = wheelIn(view, l);
    const marks = panelMarks(view.lesson, this.highlights, cursor, w?.scene.hop?.week === true);
    if (w !== undefined) {
      const { held, peg } = this.#wheelNow(w, wheelHeldOf(w.scene, view.state));
      // While the peg flies, a mark on it waits for it to land.
      const parts = this.shown(view, l).filter((p) => peg === undefined || p.id !== pegPart);
      return {
        label: wheelSaid(this.lang).panel,
        keys: said(this.lang).keys,
        figures: [
          ...w.l.figures,
          ...wheelLaid(w.scene, w.l, held, peg),
          ...wheelMarkFigures(marks, parts, w.l),
        ].map((drawn) => this.figure(drawn)),
      };
    }
    const dial = l as Layout;
    const held = heldIn(view);
    const laid = held === undefined ? [] : this.#laid(dial, held);
    const showing = this.showing(view);
    const shown = showing === undefined ? undefined : shownLaid(dial, showing);
    // The solver's marks lie under the lesson's, the highlights and the cursor.
    const all = [...(shown?.marks ?? []), ...marks];
    return {
      label: said(this.lang).panel,
      keys: said(this.lang).keys,
      figures: [
        ...[...dial.figures, ...laid, ...(shown?.figures ?? [])].map((drawn) => this.figure(drawn)),
        ...markFigures(all, this.#marked(view, dial), dial).map((drawn) => this.figure(drawn)),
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

  // The wheel's state as the frame now lays it: as it stands, or, while the peg hops, its motion's.
  #wheelNow(w: OnWheel, held: WheelHeld) {
    const share = this.moving;
    if (share === undefined || this.#fromWheel === undefined) return { held, peg: undefined };
    return wheelMovingAt(w.scene, w.l, this.#fromWheel, held, share);
  }
}
