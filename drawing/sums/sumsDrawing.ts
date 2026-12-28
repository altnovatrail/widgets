// The panel of sums as SVG in the widget's document: a wall's bricks or a magic figure's circles,
// lines and tags, and the row of options with its cards; what the state lays over them — the
// numbers put there, a fork's supposition faded, a pool's spent cards faded, the card chosen on its
// disc —, and what is written of them: the sums of equal lines, a test's answer, a product's result
// taken apart or shared —; the solver's showings the tutor calls — the steps and the answer —; the
// marks over them — the rings of a showing, the part a supposition breaks at, the place chosen, a
// lesson's parts and its next tap, the tutor's highlights and the keys' cursor —; or a target of
// darts — its boards, rings, darts and totals, the darts thrown and still to throw, the options and
// the one chosen, and the rows of the totals the tutor shows under all —; and the learner's taps
// and keys as moves. What lies where, what a state and a showing lay and what a touch means are
// worked out in layout.ts, targetLayout.ts, shown.ts, targetShown.ts, showings.ts, gesture.ts and
// marks.ts; the document, its touch, keys and camera are the panel's every kind shares,
// panelDrawing.ts; this module lays what is the kind's own.
import {
  heldAt,
  isApart,
  type Move,
  placesTogether,
  type Scene,
  type State,
} from "../../kinds/sums/kind.js";
import { type Supposition, supposition } from "../../kinds/sums/suppose.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import {
  chosenAfter,
  dartsLeft,
  holds,
  mayRefuse,
  refusalOf,
  refusalWords,
  type Target,
  tapOn,
  tapSaid,
  targets,
} from "./gesture.js";
import { type Layout, panelLayout } from "./layout.js";
import { markShape, panelMarks } from "./marks.js";
import { joined, type Showing, shownLaid, shownSaid, totalsLaid } from "./showings.js";
import { ofDigits, partsOf, shownFigures, underShowing } from "./shown.js";
import { shownTargets, targetParts } from "./targetShown.js";
import { panelLabel, said } from "./text.js";

type Seen = View<Scene, State, Move>;

/** The place to fill chosen, by its part. */
type Chosen = string;

export class SumsDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  Layout,
  Target,
  Chosen,
  Showing
> {
  /** The supposition of the state last laid, worked out once for it. */
  #supposed?: { readonly scene: Scene; readonly state: State; readonly laid: Supposition | null };

  /** The rows of the totals the layout keeps room for under all. */
  #rows = 0;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "sums", joined);
  }

  // The rows of the totals the tutor shows take room under all the panel lays. A lesson's step may
  // hide the row of options, its cards or a target's options.
  protected laidOut(scene: Scene, width: number, hidden: readonly string[]): Layout {
    const view = this.view;
    const showing = view === undefined ? undefined : this.showing(view);
    this.#rows = showing?.totals?.rows.length ?? 0;
    return totalsLaid(panelLayout(scene, width, hidden), showing);
  }

  // A new scene takes the tutor's showings away whatever its version, before it is laid out, so
  // that its panel keeps no room for another scene's totals.
  override show(view: Seen, change: Change<Move>): void {
    if (view.scene !== this.view?.scene) this.unshown();
    super.show(view, change);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const parts =
      l.target === null
        ? partsOf(
            l,
            view.scene,
            view.state,
            this.lang,
            this.#supposition(view),
            this.showing(view)?.numbers,
          )
        : targetParts(l.target, view.scene, view.state, this.lang);
    return shownSaid(parts, this.showing(view), this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(l, view.scene, isApart(view.scene, view.state));
  }

  // A ring holds a touch between its edges, not across the box it shares with the rings within.
  protected override holds(target: Target, p: Point): boolean {
    return holds(target, p);
  }

  // A scene with a pool, with darts to throw or that takes no choice keeps the line under the
  // panel for the tap it may refuse: a spent card's choice, a 0 first in a number, a throw past the darts, a card
  // before a place.
  protected override refuses(scene: Scene): boolean {
    return mayRefuse(scene);
  }

  protected override barWords(scene: Scene): readonly string[] {
    return refusalWords(scene, this.lang);
  }

  // A new state moves nothing the panel lays out but the rows of the totals, which go with the
  // showing of their version — a version the shell lays again keeps its own —; a new scene is laid
  // out anew already.
  protected turned(scene: boolean, state: boolean): void {
    if (state && !scene) this.reshown();
  }

  // A showing's totals lay their rows under all, which clear takes away; nothing above them moves.
  protected override reshown(): void {
    const view = this.view;
    if (view === undefined) return;
    if ((this.showing(view)?.totals?.rows.length ?? 0) !== this.#rows) this.relay();
  }

  // A showing says on the parts under it what it lays, and clear takes the words away: the shell is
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

  // The labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // A tap on a target: its move played, or the place it chooses or lets go, and what the panel says
  // of it — on the line under the panel too, where the rules or the scene refused it.
  protected entered(view: Seen, l: Layout, target: Target): void {
    const before = this.chosen ?? null;
    const held = before === null ? null : heldAt(view.scene, view.state, before);
    const together = before === null ? [] : placesTogether(view.scene, before);
    const tap = tapOn(target, before, view.scene.chooses, held, together);
    const taken = tap.move === undefined ? undefined : this.surface.play(tap.move);
    const refused = refusalOf(taken);
    this.chosen = chosenAfter(tap, before, refused) ?? undefined;
    const now = this.view ?? view;
    const laid = this.layout ?? l;
    const left = dartsLeft(now.scene, now.state);
    const digits = ofDigits(now.scene);
    const words = tapSaid(tap, target, this.shown(now, laid), refused, this.lang, left, digits);
    this.tell(words, refused !== undefined || tap.placeFirst === true);
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const words = said(this.lang);
    const laid = this.#supposition(view);
    const showing = shownLaid(l, this.showing(view));
    const state = shownFigures(
      l,
      view.scene,
      view.state,
      laid,
      this.showing(view)?.numbers,
      this.lang,
    );
    const parts = new Map(this.shown(view, l).map((part) => [part.id, part] as const));
    const t = l.target;
    const marks = [
      ...showing.marks,
      ...panelMarks(
        laid,
        this.chosen === undefined ? [] : placesTogether(view.scene, this.chosen),
        view.lesson,
        this.highlights,
        cursor,
        t !== null,
      ),
    ];
    return {
      label: panelLabel(l.form, view.scene, this.lang),
      keys: t !== null ? words.targetKeys : ofDigits(view.scene) ? words.columnKeys : words.keys,
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...(t === null ? [] : t.figures.map((drawn) => this.figure(drawn))),
        ...(t === null ? [] : shownTargets(t, view.scene, view.state)).map((d) => this.figure(d)),
        // The disc of the card chosen under its card.
        ...state.figures.map((drawn) => this.figure(drawn)),
        ...state.stamps.map((stamp) => this.stamp(stamp)),
        ...showing.figures.map((drawn) => this.figure(drawn)),
        ...marks.flatMap((mark) => {
          const part = parts.get(mark.id);
          if (part === undefined) return [];
          const shape = markShape(mark, part, l);
          if ("rect" in shape) return [this.rect(`mark ${mark.kind}`, shape.rect, shape.rect.r)];
          const points = shape.polygon.map((p) => `${p.x} ${p.y}`).join(" ");
          return [this.el("polygon", `mark ${mark.kind}`, { points })];
        }),
      ],
    };
  }

  // The supposition a view's state lays, worked out once for each state, for the core forces it;
  // under a showing, less what it writes out.
  #supposition(view: Seen): Supposition | null {
    let kept = this.#supposed;
    if (kept === undefined || kept.scene !== view.scene || kept.state !== view.state) {
      kept = {
        scene: view.scene,
        state: view.state,
        laid: supposition(view.scene, view.state),
      };
      this.#supposed = kept;
    }
    return underShowing(view.scene, kept.laid, this.showing(view)?.numbers);
  }
}
