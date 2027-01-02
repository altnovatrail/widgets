// The panel of dots as SVG in the widget's document: a drawing of lines, or of squared paper, with
// the pieces a state shades under its lines, or the pegs of a lattice with its bands and what the
// bands checked lay, or sticks on a lattice with its empty places and the tally, or a text of
// digits and signs laid with sticks, the stick the learner lifted on its disc and the empty places
// of its number dashed, or a plane figure with its sides' lengths, ticks, the sides walked with the
// ladybird and the steps pushed out, or a figure on squared paper with its halves joined, or a
// figure to draw with its points, the lines drawn and the pencil's point, or a sheet cut apart, a
// triangle in its rectangle, a ring of points to join, lines with angles marked, a picture of areas
// or one of half circles, with the buttons that act on them; the row of options of numbers or of
// sums; the line of copies; the line of figures the tutor shows under it, the squares it shades
// under the sticks, the sticks it puts in green and their ghosts, and the answer framed or ringed;
// the marks over them — the number chosen, a lesson's parts and its next tap, the tutor's
// highlights and the keys' cursor —; the learner's taps and keys as moves, a length, or how many
// short sides a side is, by a tap on a side and one on its number; over a text whose sticks move,
// over halves to join and over a figure to draw, the learner's undo and reset, PanelDrawing's; and,
// under the panel, the line that says why the rules refused a tap. The stick lifted, or the side or
// the point chosen, is the part the learner chose for the next tap, which PanelDrawing keeps and
// lets go. What lies where and what a touch means is worked out in layout.ts, lattice.ts,
// sticks.ts, symbols.ts, copies.ts, checked.ts, showing.ts, shown.ts, gesture.ts and marks.ts; the
// document, its touch, keys, camera and the showings kept by their version are the panel's every
// kind shares, panelDrawing.ts; this module lays what is the kind's own. No state and no showing
// moves a part: a copy kept past a full line starts another under it, the figures shown lie under
// all, and the panel asks the height it then takes.
import type { Move, Scene, State } from "../../kinds/dots/kind.js";
import { LEFT_BUTTON, RIGHT_BUTTON } from "../../kinds/dots/roundsParts.js";
import { APART_BUTTON } from "../../kinds/dots/sheet.js";
import { HEIGHT_BUTTON } from "../../kinds/dots/triangle.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { anglesSaid } from "./anglesText.js";
import { copiesLaid } from "./copies.js";
import { crossed, holds, refusalWords, type Target, tapSaid, targets } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { markFigures, panelMarks } from "./marks.js";
import { regionsSaid } from "./regionsText.js";
import { roundsSaid } from "./roundsText.js";
import { heldOf, heldUnder, shownParts, sized, stateLaid } from "./showing.js";
import { joined, type Showing, type ShownLaid, shownLaid } from "./shown.js";
import { undoes } from "./symbols.js";
import { type Language, refusal, said } from "./text.js";

type Seen = View<Scene, State, Move>;

/**
 * The panel's name for a screen reader: of a drawing, of sticks on a table, of digits, of a
 * figure's lengths, of one to draw, of a sheet cut apart, of a triangle, of a ring, of angles, of
 * areas or of half circles.
 */
function panelName(l: Layout, lang: Language): string {
  const w = said(lang);
  if (l.text !== null) return w.digitsPanel;
  if (l.plane !== null) return w.planePanel;
  if (l.squares !== null) return w.squaresPanel;
  if (l.stroke !== null) return w.strokePanel;
  if (l.sheet !== null) return w.sheetPanel;
  if (l.triangles !== null) return w.trianglePanel;
  if (l.ring !== null) return w.ringPanel;
  if (l.angles !== null) return anglesSaid(lang).panel;
  if (l.regions !== null) return regionsSaid(lang).panel;
  if (l.rounds !== null)
    return roundsSaid(lang)[l.rounds.of === "arcs" ? "arcsPanel" : "halvesPanel"];
  return l.sticks === null ? w.panel : w.sticksPanel;
}

export class DotsDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  Layout,
  Target,
  string,
  Showing
> {
  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "dots", joined);
  }

  protected override undoes(scene: Scene): boolean {
    // Two halves joined stay joined for a tap, a line drawn stays drawn, a side led on stays so and an
    // area passed on stays written, and the undo takes each back. A bulge moved, a dividing point
    // and a length on a half circle go back by a tap of their own.
    return (
      undoes(scene) ||
      (["join", "draw", "prolong", "pass"] as const).some((one) => scene.plays.has(one))
    );
  }

  // The copies refuse a tap, and so does a place a stick is laid on already, where a tap lays one,
  // and a side or a length of a plane figure whose sides take taps, a square whose halves do, a
  // point of a figure to draw, a side led on or an angle, a point or a piece of a picture of areas, and a sign of a text a stick goes across: a lattice or a figure too
  // small for a finger keeps no line.
  protected override refuses(scene: Scene): boolean {
    return (
      scene.plays.has("keep") ||
      (this.layout?.lays ?? false) ||
      (this.layout?.plane?.taps.size ?? 0) > 0 ||
      (this.layout?.squares?.joins ?? false) ||
      (this.layout?.stroke?.draws ?? false) ||
      (this.layout?.triangles?.places.length ?? 0) > 0 ||
      (["prolong", "carry", "fill"] as const).some((one) => this.layout?.angles?.taps.has(one)) ||
      (this.layout?.regions?.taps.size ?? 0) > 0 ||
      (this.layout?.rounds?.taps.size ?? 0) > 0 ||
      crossed(this.layout)
    );
  }

  protected override buttons(scene: Scene): readonly string[] {
    return [
      ...(scene.plays.has("apart") ? [APART_BUTTON] : []),
      ...(scene.plays.has("height") ? [HEIGHT_BUTTON] : []),
      ...(scene.plays.has("shift") ? [LEFT_BUTTON, RIGHT_BUTTON] : []),
    ];
  }

  protected override barWords(scene: Scene): readonly string[] {
    return refusalWords(scene, this.layout, this.lang);
  }

  // The panel laid for the view's state and the tutor's showing where the scene is the view's: its
  // copies may take more than one line, and the figures shown a line of their own. A lesson's step
  // may hide the row of options or its things, and a host that takes the touches the buttons.
  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout {
    const l = layout(scene, width, hidden, hosted);
    const view = this.view;
    return view?.scene === scene ? sized(l, scene, view.state, this.showing(view)) : l;
  }

  /** What the tutor's showing of the view's version lays under a state laid to a height. */
  #told(view: Seen, l: Layout, height: number): ShownLaid | undefined {
    const showing = this.showing(view);
    if (showing === undefined) return undefined;
    const { apart, marks, worked, turned } = heldOf(view.scene, view.state);
    const areas = worked;
    return shownLaid(l, height, showing, { apart, led: marks.led, areas, turned, lang: this.lang });
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const held = heldUnder(view.scene, view.state, this.showing(view));
    const laid = stateLaid(l, held, this.chosen, this.lang);
    return shownParts(l, held, laid, this.lang, this.#told(view, l, laid.height));
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    const held = heldOf(view.scene, view.state);
    const lying = held.text.map((symbol) => symbol.held);
    return targets(
      view.scene,
      l,
      copiesLaid(l, held.kept),
      lying,
      this.chosen,
      held.walked,
      held.joined,
      held.marks.led,
      held.turned,
    );
  }

  // A piece or a band takes a touch within its shape, not its box.
  protected override holds(target: Target, p: Point): boolean {
    return holds(target, p);
  }

  // A new scene takes the tutor's showings away whatever its version: two scenes that start alike
  // lay one state, and the first one's figures are not the second's.
  protected turned(scene: boolean, _state: boolean): void {
    if (scene) this.unshown();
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

  // A tap on a stick of a text lifts it, or puts it back where it is the one lifted, and one on a
  // side, a point of a ring or an angle chooses it or lets it go: no move, the part's look changed, so the shell is owed word. A
  // number tapped with no side or angle chosen is refused as the rules refuse a move. Any other tap's
  // move is played, a length written, or a number, lets its side go, an angle carried or written on and
  // a piece passed on are let go, and so are a half circle moved or written on, and the panel says
  // what it did, or why, on the line under the panel too, where the rules refused it.
  protected entered(_view: Seen, _l: Layout, target: Target): void {
    let refused: string | undefined;
    if (target.refused !== undefined) {
      refused = target.refused;
      this.refuse(refusal(refused, this.lang));
    } else if (target.move === undefined) {
      this.chosen = this.chosen === target.lift ? undefined : target.lift;
      this.owed = true;
    } else {
      const taken = this.surface.play(target.move);
      refused = taken.ok ? undefined : taken.reason;
      if (refused !== undefined) this.refuse(refusal(refused, this.lang));
      else if (
        ["write", "measure", "carry", "fill", "pass", "fit", "arc"].some(
          (one) => one in (target.move as Move),
        )
      ) {
        this.chosen = undefined;
        this.owed = true;
      } else if ("shift" in target.move) {
        // A new state lets the part chosen go, but an arrow is tapped again and again for one
        // point.
        this.chosen = target.move.shift.dot;
        this.owed = true;
      }
    }
    const view = this.view;
    const l = this.layout;
    const parts = view === undefined || l === undefined ? [] : this.shown(view, l);
    this.say(tapSaid(target, parts, refused, this.lang));
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const held = heldUnder(view.scene, view.state, this.showing(view));
    const laid = stateLaid(l, held, this.chosen, this.lang);
    const told = this.#told(view, l, laid.height);
    const marks = panelMarks(
      held,
      told?.marks ?? [],
      view.lesson,
      this.highlights,
      cursor,
      l.plane?.taps.has("measure") === true ||
        l.ring !== null ||
        l.angles !== null ||
        l.regions !== null ||
        l.rounds !== null
        ? undefined
        : laid.side,
    );
    const parts = shownParts(l, held, laid, this.lang, told);
    return {
      label: panelName(l, this.lang),
      keys: w.keys,
      figures: [
        ...[
          ...laid.shaded,
          ...(told?.under ?? []),
          ...l.figures,
          ...laid.lengths,
          ...laid.sticks,
          ...(told?.over ?? []),
        ].map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        ...l.sums.map((sum) => this.roomed(sum.words, sum.room)),
        ...(laid.copies?.figures ?? []).map((drawn) => this.figure(drawn)),
        ...(told?.figures ?? []).map((drawn) => this.figure(drawn)),
        ...laid.checks.figures.map((drawn) => this.figure(drawn)),
        ...laid.checks.steps.map((steps) => this.roomed(steps.words, steps.room)),
        ...markFigures(marks, parts, l, l.height).map((drawn) => this.figure(drawn)),
      ],
    };
  }
}
