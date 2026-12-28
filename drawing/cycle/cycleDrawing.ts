// The panel of cycle as SVG in the widget's document, in the mode of its scene. A dial: its rows
// of clocks, each face with its hours, its label and, under a clock that turns, its two buttons;
// the state over them — the clock chosen ringed, a turned clock's start faded and its hops
// numbered, the hands as each clock shows now. A wheel of days: the days round a ring, the sheets,
// the buttons and the strip's room; the state over them — the day chosen ringed, the peg, its
// start faded, the hops numbered from today and the strip of the days counted. A month's page or a
// strip of dates: the headings, the dates with their marks, blots and "?", and the buttons; the
// state over them — the peg on its date, its start faded and the trail of its hops numbered —, or,
// on a page whose 1st a learner lays or whose month may be supposed longer or shorter, the dates as
// the state lays them. Two clocks that part: their faces, the buttons and the table; the state over
// them — both clocks' hands and the lines written —. A ring of places: its places, the buttons and
// the strip of the jumps; the state over them — the arcs, the digits written, the place the count
// stands at — under the learner's undo, since a jump has no way back of its own. Over each the
// marks — a lesson's parts and its next tap, the tutor's highlights and the keys' cursor —; the
// solver's showings the tutor asks, the way and the answer, in every mode; the learner's taps and
// keys as moves; and, under the panel, the line that says why the rules refused a tap. A hop moves
// the hands an hour or five minutes at a time, both clocks' at once where they part, or the peg a
// day, or a week once round a wheel or a row down a page. What lies where, what a touch means, how
// a hop runs and what a showing lays are worked out in layout.ts, showing.ts, shown.ts,
// daysShown.ts, wheel.ts, wheelShowing.ts, page.ts, pageShowing.ts, drift.ts, driftShowing.ts,
// ring.ts, ringShowing.ts, gesture.ts and marks.ts; the document, its touch, keys, camera, frames
// and the showings kept by their version are the panel's every kind shares, panelDrawing.ts; this
// module lays what is the kind's own.
import { handPart } from "../../kinds/cycle/dial.js";
import { isPair, linePart } from "../../kinds/cycle/drift.js";
import type { DriftScene } from "../../kinds/cycle/driftScene.js";
import {
  type Move,
  onDial,
  onDrift,
  onPage,
  onRing,
  onWheel,
  type Scene,
  type State,
} from "../../kinds/cycle/kind.js";
import { pageStart } from "../../kinds/cycle/pagePlay.js";
import type { PageScene } from "../../kinds/cycle/pageScene.js";
import { parts } from "../../kinds/cycle/parts.js";
import { placePart } from "../../kinds/cycle/ring.js";
import type { RingScene } from "../../kinds/cycle/ringScene.js";
import { pegPart } from "../../kinds/cycle/wheel.js";
import type { WheelScene } from "../../kinds/cycle/wheelScene.js";
import type { Change, Settings, Surface, View } from "../../shell/widget.js";
import type { Drawn } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import type { Mark } from "../solver.js";
import { pageShownLaid, wheelShownLaid } from "./daysShown.js";
import { type DriftLayout, driftLayout, laysDrift } from "./drift.js";
import {
  type DriftHeld,
  driftHeldOf,
  driftLaid,
  driftMotionOf,
  driftMovingAt,
  driftShownLaid,
  driftShownParts,
  heldUnder,
} from "./driftShowing.js";
import {
  beginTargets,
  driftTargets,
  pageTargets,
  reachIn,
  ringTargets,
  type Target,
  tapSaid,
  targets,
  wheelTargets,
} from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import {
  markFigures,
  pageMarkFigures,
  panelMarks,
  ringMarkFigures,
  wheelMarkFigures,
} from "./marks.js";
import { laysPage, type PageLayout, pageAt, pageLayout } from "./page.js";
import {
  type PageHeld,
  pageHeldOf,
  pageLaid,
  pageMotionOf,
  pageMovingAt,
  pageShownParts,
} from "./pageShowing.js";
import { laysRing, type RingLayout, ringLayout } from "./ring.js";
import {
  type RingHeld,
  ringHeldOf,
  ringLaid,
  ringMotionOf,
  ringMovingAt,
  ringShownLaid,
  ringShownParts,
  ringUnder,
  standing,
} from "./ringShowing.js";
import { type Held, heldOf, motionOf, movingAt, shownParts, stateLaid } from "./showing.js";
import { joined, type Showing, shownLaid, shownSaid } from "./shown.js";
import { driftSaid, pageSaid, ringRefusals, ringSaid, said, wheelPanel } from "./text.js";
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

/** The panel laid for a scene of cycle: a dial's, a wheel's, a page's, of two clocks that part or a ring's. */
type PanelLayout = Layout | WheelLayout | PageLayout | DriftLayout | RingLayout;

/** A dial's panel, which none of the other modes' is. */
const laysDial = (l: PanelLayout): l is Layout =>
  !laysWheel(l) && !laysPage(l) && !laysDrift(l) && !laysRing(l);

/** What a view holds of a dial's state; nothing on a scene the dial does not lay. */
const heldIn = (view: Seen): Held | undefined =>
  onDial(view.scene) ? heldOf(view.scene, view.state) : undefined;

/** A wheel's scene with the panel laid for it; none on a scene of another mode. */
type OnWheel = { readonly scene: WheelScene; readonly l: WheelLayout };

const wheelIn = (view: Seen, l: PanelLayout): OnWheel | undefined =>
  onWheel(view.scene) && laysWheel(l) ? { scene: view.scene, l } : undefined;

/** A page's or a strip's scene with the panel laid for it; none on a scene of another mode. */
type OnPage = { readonly scene: PageScene; readonly l: PageLayout };

/** Two clocks that part with the panel laid for them; none on a scene of another mode. */
type OnDrift = { readonly scene: DriftScene; readonly l: DriftLayout };

const driftIn = (view: Seen, l: PanelLayout): OnDrift | undefined =>
  onDrift(view.scene) && laysDrift(l) ? { scene: view.scene, l } : undefined;

/** A ring with the panel laid for it; none on a scene of another mode. */
type OnRing = { readonly scene: RingScene; readonly l: RingLayout };

const ringIn = (view: Seen, l: PanelLayout): OnRing | undefined =>
  onRing(view.scene) && laysRing(l) ? { scene: view.scene, l } : undefined;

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
  #fromDrift?: DriftHeld;
  #fromRing?: RingHeld;

  /**
   * Whether the learner makes moves. A heading that lays the 1st is a button by its tap and a part
   * of the page at any time, so it is no part `buttons` may name: `reach` leaves it out itself.
   */
  #taps = true;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "cycle", joined);
  }

  override settings(settings: Settings): void {
    this.#taps = settings.learnerMoves;
    super.settings(settings);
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
    if (onDrift(scene)) return driftLayout(scene, width, hosted);
    if (onRing(scene)) return ringLayout(scene, width, hosted);
    return layout(scene, width, hidden, hosted);
  }

  // A jump of a ring and a digit written have no button that takes them back.
  protected override undoes(scene: Scene): boolean {
    return onRing(scene) && parts(scene).some((part) => part.of === "button");
  }

  protected override buttons(scene: Scene): readonly string[] {
    return parts(scene).flatMap((part) => (part.of === "button" ? [part.id] : []));
  }

  protected shown(view: Seen, l: PanelLayout): readonly StagePart[] {
    const parts = this.#stateParts(view, l);
    const showing = this.showing(view);
    return showing === undefined ? parts : shownSaid(parts, showing, this.lang);
  }

  // A page's or a strip's scene with its dates as the state lays them; under the solver's showing a
  // month supposed of another length is let go, or the answer would count a date it leaves out.
  #pageIn(view: Seen, l: PanelLayout): OnPage | undefined {
    const { scene } = view;
    if (!onPage(scene) || !laysPage(l)) return undefined;
    const own = scene.supposes && this.showing(view) !== undefined;
    return { scene, l: pageAt(scene, l, own ? pageStart(scene) : view.state) };
  }

  // The parts with what the state shows of each, in the scene's mode.
  #stateParts(view: Seen, l: PanelLayout): readonly StagePart[] {
    const w = wheelIn(view, l);
    if (w !== undefined) {
      return wheelShownParts(w.scene, w.l, wheelHeldOf(w.scene, view.state), this.lang);
    }
    const p = this.#pageIn(view, l);
    if (p !== undefined) {
      return pageShownParts(p.scene, p.l, pageHeldOf(p.scene, view.state), this.lang);
    }
    const two = driftIn(view, l);
    if (two !== undefined) {
      const showing = this.showing(view);
      const held = heldUnder(driftHeldOf(two.scene, view.state), showing);
      return driftShownParts(two.l, held, this.lang, showing);
    }
    const ring = ringIn(view, l);
    if (ring !== undefined) {
      const showing = this.showing(view);
      const held = ringUnder(ringHeldOf(ring.scene, view.state), showing);
      return ringShownParts(ring.l, held, this.lang, showing);
    }
    const held = heldIn(view);
    if (held === undefined || !laysDial(l)) return [];
    return shownParts(l, held, this.lang);
  }

  protected reach(view: Seen, l: PanelLayout): readonly Target[] {
    const w = wheelIn(view, l);
    if (w !== undefined) return wheelTargets(w.scene, w.l);
    const p = this.#pageIn(view, l);
    if (p !== undefined) return [...(this.#taps ? beginTargets(p.l) : []), ...pageTargets(p.l)];
    if (laysDrift(l)) return driftTargets(l);
    if (laysRing(l)) return ringTargets(l);
    return laysDial(l) ? targets(l) : [];
  }

  // A clock that turns refuses a hop further from its start than its scene lets it, a whole turn by
  // hours and two hours or as many as the scene says by minutes; the peg one past the days its
  // count needs, or off the dates of a page or a strip; two clocks that part an hour before their
  // start or past the table's last; a ring's token past its jumps or its count.
  protected override refuses(scene: Scene): boolean {
    if (onWheel(scene) || onPage(scene)) return scene.hop !== null;
    if (onRing(scene)) return this.undoes(scene);
    return onDrift(scene) ? scene.hops : scene.turning !== null;
  }

  // A ring's refusals wrap on a phone's panel, each of its own scene's.
  protected override barWords(scene: Scene): readonly string[] {
    return onRing(scene) ? ringRefusals(scene, this.lang) : [];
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
    if (onDrift(scene)) {
      const from = driftHeldOf(scene, before.state);
      this.#fromDrift = from;
      return driftMotionOf(from, driftHeldOf(scene, view.state));
    }
    if (onRing(scene)) {
      const from = ringHeldOf(scene, before.state);
      this.#fromRing = from;
      return ringMotionOf(scene, from, ringHeldOf(scene, view.state));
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
    const acted = { ...target, acts: this.#acted(view, target) };
    const words = tapSaid(acted, parts, refused, this.lang, reachIn(seen.scene, target.move));
    if (refused === undefined) this.say(words);
    else this.refuse(words);
    this.lay();
  }

  // The part a tap acted on where it goes with the state: on a ring the place the count stands at,
  // or the last digit written; of two wrong clocks the line of the table, which says all it shows.
  #acted(view: Seen | undefined, target: Target): string {
    const scene = view?.scene;
    if (view === undefined || scene === undefined) return target.acts;
    if (onRing(scene)) {
      const held = ringHeldOf(scene, view.state);
      const last = scene.mode === "digits" ? Math.min(held.written, scene.ring.digits.length) : 0;
      return placePart(standing(scene, held) ?? last);
    }
    if (!onDrift(scene) || !isPair(scene.drift)) return target.acts;
    return linePart(driftHeldOf(scene, view.state).hours);
  }

  protected draw(view: Seen, l: PanelLayout, cursor: string | undefined): Laid {
    const w = wheelIn(view, l);
    const p = this.#pageIn(view, l);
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
    const two = driftIn(view, l);
    if (two !== undefined) return this.#drift(view, two, marks);
    const ring = ringIn(view, l);
    if (ring !== undefined) return this.#ring(view, ring, marks);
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
        ...markFigures(all, this.#stilled(view, dial), dial).map((drawn) => this.figure(drawn)),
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

  // Two clocks that part: the faces, the table and the buttons, the state over them, and the marks.
  #drift(view: Seen, { scene, l }: OnDrift, marks: readonly Mark[]): Laid {
    const showing = this.showing(view);
    const held = heldUnder(driftHeldOf(scene, view.state), showing);
    const shown = showing === undefined ? undefined : driftShownLaid(l, held, showing);
    const share = this.moving;
    const from = this.#fromDrift;
    const now =
      share === undefined || from === undefined
        ? { held, turns: undefined }
        : driftMovingAt(l, from, held, share);
    return {
      label: driftSaid(this.lang).panel,
      keys: said(this.lang).keys,
      figures: [
        ...l.figures,
        ...driftLaid(l, now.held, this.lang, now.turns),
        ...(shown?.figures ?? []),
        ...pageMarkFigures([...(shown?.marks ?? []), ...marks], this.#stilled(view, l), l),
      ].map((drawn) => this.figure(drawn)),
    };
  }

  // A ring: its line, the strip's rooms and the buttons; the arcs, the places and the token; the
  // solver's showing and the marks over all.
  #ring(view: Seen, { scene, l }: OnRing, marks: readonly Mark[]): Laid {
    const showing = this.showing(view);
    const held = ringUnder(ringHeldOf(scene, view.state), showing);
    const shown = showing === undefined ? undefined : ringShownLaid(l, held, showing);
    const share = this.moving;
    const from = this.#fromRing;
    const now =
      share === undefined || from === undefined ? { held } : ringMovingAt(l, from, held, share);
    const words = ringSaid(this.lang);
    return {
      label: scene.mode === "rests" ? words.rests : words.digits,
      keys: said(this.lang).keys,
      figures: [
        ...l.figures,
        ...ringLaid(l, now.held, this.lang, "token" in now ? now.token : undefined),
        ...(shown?.figures ?? []),
        ...ringMarkFigures([...(shown?.marks ?? []), ...marks], this.shown(view, l), l),
      ].map((drawn) => this.figure(drawn)),
    };
  }

  // The parts a mark is laid on: while the peg flies, a mark on it waits for it to land.
  #landed(view: Seen, l: PanelLayout, flying: unknown): readonly StagePart[] {
    const parts = this.shown(view, l);
    return flying === undefined ? parts : parts.filter((part) => part.id !== pegPart);
  }

  // The parts a mark is laid on: while a hop runs the hands stand between two numbers, so a mark on
  // a hand waits for it to land.
  #stilled(view: Seen, l: Layout | DriftLayout): readonly StagePart[] {
    const parts = this.shown(view, l);
    if (this.moving === undefined) return parts;
    const clocks = l.clocks.map((c) => c.clock.id);
    const hands = new Set(
      clocks.flatMap((clock) => [handPart(clock, "short"), handPart(clock, "long")]),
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
