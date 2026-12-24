// The panel of cycle as SVG in the widget's document, in the mode of its scene. A dial: its rows
// of clocks, each face with its hours, its label and, under a clock that turns, its two buttons;
// the state over them — the clock chosen ringed, a turned clock's start faded and its hops
// numbered, the hands as each clock shows now. A wheel of days: the days round a ring, the sheets,
// the buttons and the strip's room; the state over them — the day chosen ringed, the peg, its
// start faded, the hops numbered from today and the strip of the days counted. A month's page or a
// strip of dates: the headings, the dates with their marks, blots and "?", and the buttons; the
// state over them — the peg on its date, its start faded and the trail of its hops numbered. Over
// each the marks — a lesson's parts and its next tap, the tutor's highlights and the keys' cursor
// —; the solver's showings the tutor asks, the way and the answer, in every mode; the learner's
// taps and keys as moves; and, under the panel, the line that says why the rules refused a tap. A
// hop moves the hands an hour or five minutes at a time, or the peg a day, or a week once round a
// wheel or a row down a page. What lies where, what a touch means, how a hop runs and what a
// showing lays are worked out in layout.ts, showing.ts, shown.ts, daysShown.ts, wheel.ts,
// wheelShowing.ts, page.ts, pageShowing.ts, gesture.ts and marks.ts; the document, its touch,
// keys, camera, frames and the showings kept by their version are the panel's every kind shares,
// panelDrawing.ts; this module lays what is the kind's own.
import { handPart } from "../../kinds/cycle/dial.js";
import { type Move, onPage, onWheel, type Scene, type State } from "../../kinds/cycle/kind.js";
import type { PageScene } from "../../kinds/cycle/pageScene.js";
import { parts } from "../../kinds/cycle/parts.js";
import { pegPart } from "../../kinds/cycle/wheel.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import type { Mark } from "../solver.js";
import { pageShownLaid, wheelShownLaid } from "./daysShown.js";
import { pageTargets, reachIn, type Target, tapSaid, targets, wheelTargets } from "./gesture.js";
import { type Layout, layout, onDial, unlaid } from "./layout.js";
import { markFigures, pageMarkFigures, panelMarks, wheelMarkFigures } from "./marks.js";
import { laysPage, type PageLayout, pageLayout } from "./page.js";
import {
  type PageHeld,
  pageHeldOf,
  pageLaid,
  pageMotionOf,
  pageMovingAt,
  pageShownParts,
} from "./pageShowing.js";
import { type Held, heldOf, motionOf, movingAt, shownParts, stateLaid } from "./showing.js";
import { joined, type Showing, shownLaid, shownSaid } from "./shown.js";
import { pageSaid, said, wheelPanel } from "./text.js";
import { laysWheel, type WheelLayout, wheelLayout } from "./wheel.js";
import {
  type WheelHeld,
  wheelHeldOf,
  wheelLaid,
  wheelMotionOf,
  wheelMovingAt,
  wheelShownParts,
} from "./wheelShowing.js";

type Seen = View<Scene, State, Move>;

/** The panel laid for a scene of cycle: a dial's, bare where it lays none, a wheel's or a page's. */
type PanelLayout = Layout | WheelLayout | PageLayout;

/** What a view holds of a dial's state; nothing on a scene the dial does not lay. */
const heldIn = (view: Seen): Held | undefined =>
  onDial(view.scene) ? heldOf(view.scene, view.state) : undefined;

/** A wheel's scene with the panel laid for it; none on a scene of another mode. */
type OnWheel = { readonly scene: WheelScene; readonly l: WheelLayout };

const wheelIn = (view: Seen, l: PanelLayout): OnWheel | undefined =>
  onWheel(view.scene) && laysWheel(l) ? { scene: view.scene, l } : undefined;

/** A page's or a strip's scene with the panel laid for it; none on a scene of another mode. */
type OnPage = { readonly scene: PageScene; readonly l: PageLayout };

const pageIn = (view: Seen, l: PanelLayout): OnPage | undefined =>
  onPage(view.scene) && laysPage(l) ? { scene: view.scene, l } : undefined;

export class CycleDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  PanelLayout,
  Target,
  never,
  Showing
> {
  /** The state the running motion starts from, as the view before held it, in its mode. */
  #from?: Held;
  #fromWheel?: WheelHeld;
  #fromPage?: PageHeld;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "cycle", joined);
  }

  // A clock to choose, or a mark of a date reached, that a lesson's step hides keeps its room.
  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): PanelLayout {
    if (onWheel(scene)) return wheelLayout(scene, width, hosted, hidden);
    if (onPage(scene)) return pageLayout(scene, width, hosted);
    return onDial(scene) ? layout(scene, width, hidden, hosted) : unlaid(width);
  }

  protected override buttons(scene: Scene): readonly string[] {
    return parts(scene).flatMap((part) => (part.of === "button" ? [part.id] : []));
  }

  protected shown(view: Seen, l: PanelLayout): readonly StagePart[] {
    const parts = this.#stateParts(view, l);
    const showing = this.showing(view);
    return showing === undefined ? parts : shownSaid(parts, showing, this.lang);
  }

  // The parts with what the state shows of each, in the scene's mode.
  #stateParts(view: Seen, l: PanelLayout): readonly StagePart[] {
    const w = wheelIn(view, l);
    if (w !== undefined) {
      return wheelShownParts(w.scene, w.l, wheelHeldOf(w.scene, view.state), this.lang);
    }
    const p = pageIn(view, l);
    if (p !== undefined) {
      return pageShownParts(p.scene, p.l, pageHeldOf(p.scene, view.state), this.lang);
    }
    const held = heldIn(view);
    if (held === undefined || laysWheel(l) || laysPage(l)) return [];
    return shownParts(l, held, this.lang);
  }

  protected reach(view: Seen, l: PanelLayout): readonly Target[] {
    const w = wheelIn(view, l);
    if (w !== undefined) return wheelTargets(w.scene, w.l);
    const p = pageIn(view, l);
    if (p !== undefined) return pageTargets(p.l);
    return laysWheel(l) || laysPage(l) ? [] : targets(l);
  }

  // A clock that turns refuses a hop further from its start than its scene lets it, a whole turn by
  // hours and two hours or as many as the scene says by minutes; the peg one past the days its
  // count needs, or off the dates of a page or a strip.
  protected override refuses(scene: Scene): boolean {
    if (onWheel(scene) || onPage(scene)) return scene.hop !== null;
    return onDial(scene) && scene.turning !== null;
  }

  // A hop of each number a clock's hand passed, or of each leg the peg runs, from where the view
  // before stood.
  protected override motion(before: Seen, view: Seen, _change: Change<Move>): number {
    const { scene } = view;
    if (onWheel(scene)) {
      const from = wheelHeldOf(scene, before.state);
      this.#fromWheel = from;
      return wheelMotionOf(from, wheelHeldOf(scene, view.state), scene.wheel.days.length);
    }
    if (onPage(scene)) {
      const from = pageHeldOf(scene, before.state);
      this.#fromPage = from;
      return pageMotionOf(from, pageHeldOf(scene, view.state));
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
  protected entered(seen: Seen, _l: PanelLayout, target: Target): void {
    const taken = this.surface.play(target.move);
    const refused = taken.ok ? undefined : taken.reason;
    const view = this.view;
    const l = this.layout;
    const parts = view === undefined || l === undefined ? [] : this.shown(view, l);
    const words = tapSaid(target, parts, refused, this.lang, reachIn(seen.scene, target.move));
    if (refused === undefined) this.say(words);
    else this.refuse(words);
    this.lay();
  }

  protected draw(view: Seen, l: PanelLayout, cursor: string | undefined): Laid {
    const w = wheelIn(view, l);
    const p = pageIn(view, l);
    const week = (w ?? p)?.scene.hop?.week === true;
    const marks = panelMarks(view.lesson, this.highlights, cursor, week);
    if (w !== undefined) {
      const { held, peg } = this.#wheelNow(w, wheelHeldOf(w.scene, view.state));
      const showing = this.showing(view);
      const shown = showing === undefined ? undefined : wheelShownLaid(w.scene, w.l, held, showing);
      return {
        label: wheelPanel(this.lang, w.scene.wheel.unit),
        keys: said(this.lang).keys,
        figures: [
          ...w.l.figures,
          ...wheelLaid(w.scene, w.l, held, peg),
          ...(shown?.figures ?? []),
          ...wheelMarkFigures([...(shown?.marks ?? []), ...marks], this.#landed(view, l, peg), w.l),
        ].map((drawn) => this.figure(drawn)),
      };
    }
    if (p !== undefined) return this.#page(view, p, marks);
    const dial = l as Layout;
    const held = heldIn(view);
    const laid = held === undefined ? [] : this.#laid(dial, held);
    const showing = this.showing(view);
    const shown = showing === undefined ? undefined : shownLaid(dial, showing, this.lang);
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

  // A page or a strip: the cells, their numbers, the headings and the buttons; the marks' pictures
  // and the blots over them; the peg and its trail; the marks over all.
  #page(view: Seen, p: OnPage, marks: readonly Mark[]): Laid {
    const { held, peg } = this.#pageNow(p, pageHeldOf(p.scene, view.state));
    const words = pageSaid(this.lang);
    const showing = this.showing(view);
    const shown = showing === undefined ? undefined : pageShownLaid(p.scene, p.l, held, showing);
    return {
      label: p.scene.mode === "strip" ? words.strip : words.panel,
      keys: said(this.lang).keys,
      figures: [
        ...p.l.figures.map((drawn) => this.figure(drawn)),
        ...p.l.stamps.map((stamp) => this.stamp(stamp)),
        ...[
          ...pageLaid(p.scene, p.l, held, peg),
          ...(shown?.figures ?? []),
          ...pageMarkFigures(
            [...(shown?.marks ?? []), ...marks],
            this.#landed(view, p.l, peg),
            p.l,
          ),
        ].map((drawn) => this.figure(drawn)),
      ],
    };
  }

  // The parts a mark is laid on: while the peg flies, a mark on it waits for it to land.
  #landed(view: Seen, l: PanelLayout, flying: unknown): readonly StagePart[] {
    const parts = this.shown(view, l);
    return flying === undefined ? parts : parts.filter((part) => part.id !== pegPart);
  }

  // The parts a mark is laid on: while a hop runs the hands stand between two numbers, so a mark on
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
    if (share === undefined || this.#from === undefined) return stateLaid(l, held, this.lang);
    const { held: now, turn } = movingAt(this.#from, held, share);
    return stateLaid(l, now, this.lang, turn);
  }

  // The wheel's state as the frame now lays it: as it stands, or, while the peg hops, its motion's.
  #wheelNow(w: OnWheel, held: WheelHeld) {
    const share = this.moving;
    if (share === undefined || this.#fromWheel === undefined) return { held, peg: undefined };
    return wheelMovingAt(w.scene, w.l, this.#fromWheel, held, share);
  }

  // The page's state as the frame now lays it: as it stands, or, while the peg hops, its motion's.
  #pageNow(p: OnPage, held: PageHeld) {
    const share = this.moving;
    if (share === undefined || this.#fromPage === undefined) return { held, peg: undefined };
    return pageMovingAt(p.scene, p.l, this.#fromPage, held, share);
  }
}
