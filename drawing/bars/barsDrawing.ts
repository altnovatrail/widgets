// The panel of bars as SVG in the widget's document, in either mode. Of parts: the groups in their
// holders, each thing's picture and the strip of its parts, the fence closed, open or over heads,
// the buttons under a group, the bar of the whole with its numbers and the options; the state over
// them — the bar filled in the groups' tints with the counts in steps, the option chosen ringed —;
// the solver's showings the tutor asks, the count in steps and the answer, a group keeping slots
// for the answer's faded things while they stand. Of rows: a row for each group or kind, the things
// that came in their tints and the places left, the lines of the pairs, the thing a tap chose to
// move or to pair on its disc, the buttons, the time the years reach, and the options. Over all the
// marks of a lesson's parts and its next tap, the tutor's highlights and the keys' cursor; the
// learner's taps and keys as moves, a thing of a row chosen for the next tap; and, under the panel,
// the line that says why the rules refused a tap. A move that fills more of the bar fills each cell
// it changes one after another. What lies where, what a touch means, what a state and a showing lay
// and how the bar fills are worked out in layout.ts, rows.ts, gesture.ts, shown.ts, showings.ts,
// marks.ts and motion.ts; the document, its touch, keys, camera, frames, the part chosen and the
// showings kept by their version are the panel's every kind shares, panelDrawing.ts; this module
// lays what is the kind's own.
import { countsOf, packedOf } from "../../kinds/bars/counts.js";
import { chosenOf, type Move, type Scene, type State } from "../../kinds/bars/kind.js";
import { pairsJson, pairsOf } from "../../kinds/bars/pairing.js";
import { hidesYears, parts } from "../../kinds/bars/parts.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import { hiddenOf, inAimed, markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { noWay, refusalWords, type Target, tapSaid, targets } from "./gesture.js";
import { addPart, type Figure, growPart, inParts, type Layout, layout } from "./layout.js";
import { panelMarks } from "./marks.js";
import { type Fill, fillMs, fillOf, unfilledAt } from "./motion.js";
import { panelLayout, pickedFigures } from "./rows.js";
import { joined, type Showing, shownLaid, shownSaid, spareOf } from "./showings.js";
import { copiesFigures, partsOf, shownFigures, stepsOf, timeFigures } from "./shown.js";
import { said } from "./text.js";

type Seen = View<Scene, State, Move>;

/** Whether a figure is a holder's, whose look the shared look of holders paints within `.holder`. */
const holderLook = (figure: Figure): boolean =>
  figure.el !== "stamp" && figure.look.startsWith("h-");

export class BarsDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  Layout,
  Target,
  string,
  Showing
> {
  /** The cells the running motion fills, one after another. */
  #fill?: Fill;
  /** The target the keys' cursor stood on before the view now being shown. */
  #under: Target | undefined;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "bars", joined);
  }

  // The panel is laid at the counts and the pairs of the state now, so a group grown past its
  // room, or things past the bar's kept room, move what lies under them; and with the slots a group
  // keeps for the answer's faded things while they stand; the options a lesson's step hides are
  // not laid.
  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout {
    const view = this.view;
    const state = view?.state ?? {};
    const spares = view === undefined ? [] : spareOf(this.showing(view));
    const pairs = Object.entries(pairsJson(scene, pairsOf(scene, state))).map(
      ([lower, upper]) => [upper, lower] as const,
    );
    return panelLayout(
      scene,
      width,
      countsOf(scene, state),
      spares,
      pairs,
      hidden,
      packedOf(scene, state),
      hosted,
    );
  }

  protected override buttons(scene: Scene): readonly string[] {
    return parts(scene).flatMap((part) => (part.of === "button" ? [part.id] : []));
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const chosen = chosenOf(view.scene, view.state);
    const parts = partsOf(l, view.scene, chosen, this.lang, this.chosen ?? null);
    const showing = this.showing(view);
    if (showing === undefined) return parts;
    return shownSaid(parts, showing, new Set(stepsOf(l, view.scene).keys()), this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(l, view.scene, this.chosen ?? null);
  }

  // A row in bands takes a tap on any of its lines.
  protected override holds(target: Target, p: Point): boolean {
    return [target.box, ...(target.more ?? [])].some((box) => inAimed({ id: target.id, box }, p));
  }

  // A thing added or moved past what a group lays, or moved along no way, or taken back past those
  // added, a head past those left plain or grown, a pair of one row or across another, a round or a box past
  // the things left, or a box taken back where none is packed, a year past the rows' room or before
  // someone is born, but on a step that hides the buttons of a year.
  protected override refuses(scene: Scene): boolean {
    return (
      scene.adds.length > 0 ||
      scene.grow ||
      scene.pair ||
      scene.ways.length > 0 ||
      scene.deal !== null ||
      scene.pack !== null ||
      (scene.year !== null &&
        !hidesYears(scene, this.view === undefined ? [] : hiddenOf(this.view)))
    );
  }

  protected override barWords(scene: Scene): readonly string[] {
    return refusalWords(scene, this.lang);
  }

  // The cells a new state fills with a look they did not have, one after another; the layout is
  // still the state before's, laid anew once the motion is timed.
  protected override motion(_before: Seen, view: Seen, _change: Change<Move>): number {
    const { scene } = view;
    const was = this.layout;
    if (!inParts(scene) || was === undefined) return 0;
    const next = layout(
      scene,
      was.width,
      countsOf(scene, view.state),
      [],
      hiddenOf(view),
      view.hosted === true,
    );
    this.#fill = fillOf(was, next, scene);
    return fillMs(this.#fill);
  }

  // A new scene takes the tutor's showings away whatever its version, before it is laid out, so
  // that no group keeps slots for another scene's faded things. The target under the cursor is
  // held by its part, not its place: an undo or the tutor's move may change how many stand before it.
  override show(view: Seen, change: Change<Move>): void {
    if (view.scene !== this.view?.scene) this.unshown();
    this.#under = this.aimed;
    super.show(view, change);
    this.#under = undefined;
  }

  // A new state lays the panel at its counts, the showings of the state before gone; a new scene is
  // laid out anew already, its cursor on its first target. A state or a step leaves the cursor on
  // the target it stood on, or, where that went, on what it came by.
  protected turned(scene: boolean, state: boolean): void {
    if (scene) return;
    if (state) this.relay();
    const [under, view, l] = [this.#under, this.view, this.layout];
    if (under === undefined || view === undefined || l === undefined) return;
    const stands = this.reach(view, l).some((t) => t.id === under.id);
    this.refocus(stands ? under.id : this.followed(under));
  }

  // The parts' labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // A showing says the count in steps and the answer on the parts under it, and clear takes the
  // words away: the shell is owed word of the parts.
  override shows(showing: Showing, version: number): void {
    this.owed = true;
    super.shows(showing, version);
  }

  override clear(): void {
    const view = this.view;
    if (view !== undefined && this.showing(view) !== undefined) this.owed = true;
    super.clear();
  }

  // The answer's faded things keep slots in their group while they stand, which may move what lies
  // beside and under it: the panel is laid out anew before it is laid.
  protected override reshown(): void {
    this.relay();
  }

  // A tap on a thing of a row chooses it to move or to pair, or lets it go where it is the one
  // chosen: no move, the thing's look changed, so the shell is owed word. Any other tap's move is
  // played. The panel says what the tap did, or why, on the line under the panel too, where the
  // rules refused it.
  protected entered(_view: Seen, _l: Layout, target: Target): void {
    let refused: string | undefined;
    if (target.undo === true) {
      refused = this.surface.undo() ? undefined : "no-undo";
      if (refused === undefined) this.refocus(target.id);
    } else if (target.move === undefined) {
      this.chosen = this.chosen === target.pick ? undefined : target.pick;
      this.owed = true;
      // The rows a thing may go to stand as one target each while it is chosen, so the targets
      // before it may change in number.
      this.refocus(target.id);
    } else {
      const taken = this.surface.play(target.move);
      refused = taken.ok ? undefined : taken.reason;
      if (taken.ok) this.refocus(this.followed(target));
      else if (noWay(target, refused)) {
        // The thing chosen is let go, so that the next tap may choose one of any row.
        const picked = this.chosen;
        this.chosen = undefined;
        this.owed = true;
        if (picked !== undefined) this.refocus(picked);
      }
    }
    const view = this.view;
    const l = this.layout;
    if (view === undefined || l === undefined) return;
    const words = tapSaid(target, view.scene, l, this.shown(view, l), refused, this.lang);
    if (refused === undefined) this.say(words);
    else this.refuse(words);
    this.lay();
  }

  // The things added stand before the buttons in the keys' order and change in number with a
  // move, so the cursor follows the part the learner acted on: «+» after an add, so that Enter
  // adds again; after a take, the thing now last added of its kind, or «+» once none is left, and
  // after a head gone back the last one still grown, or «+2», so that Enter never puts back what it
  // took.
  private followed(target: Target): string {
    const move = target.move;
    const view = this.view;
    const l = this.layout;
    if (move === undefined || view === undefined || l === undefined) return target.id;
    if ("grow" in move && move.grow.count < 0) {
      const grown = this.reach(view, l).filter(
        (t) => t.move !== undefined && "grow" in t.move && t.move.grow.count < 0,
      );
      return grown.at(-1)?.id ?? growPart(move.grow.in);
    }
    if (!("take" in move)) return target.id;
    const { from, thing } = move.take;
    const left = this.reach(view, l).filter(
      (t) =>
        t.move !== undefined &&
        "take" in t.move &&
        t.move.take.from === from &&
        t.move.take.thing === thing,
    );
    return left.at(-1)?.id ?? addPart(from, thing);
  }

  // Escape lets the thing chosen go: the cursor stays on it as the targets change back.
  protected override letGo(): boolean {
    const picked = this.chosen;
    if (!super.letGo()) return false;
    if (picked !== undefined) {
      this.refocus(picked);
      this.lay();
    }
    return true;
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const words = said(this.lang);
    const share = this.moving;
    const unfilled =
      share === undefined || this.#fill === undefined ? undefined : unfilledAt(this.#fill, share);
    const state = shownFigures(l, view.scene, chosenOf(view.scene, view.state), unfilled);
    const showing = this.showing(view);
    const written = new Set(stepsOf(l, view.scene).keys());
    const shown = showing === undefined ? undefined : shownLaid(l, view.scene, showing, written);
    // The solver's marks lie under the lesson's, the highlights and the cursor.
    const marks = [...(shown?.marks ?? []), ...panelMarks(view.lesson, this.highlights, cursor)];
    const boxes = new Map(this.shown(view, l).map((part) => [part.id, part.box] as const));
    return {
      label: inParts(view.scene) ? words.panel : words.rows,
      keys: words.keys,
      figures: [
        ...this.#laid([
          ...l.figures,
          ...state,
          ...timeFigures(l, this.lang),
          ...copiesFigures(l, this.lang),
          ...pickedFigures(l, this.chosen ?? null, view.scene),
          ...(shown?.figures ?? []),
        ]),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }

  // The figures as elements, back to front: a picture or a part's figure in the look of a thing,
  // each run of a holder's figures within the look of holders.
  #laid(figures: readonly Figure[]): SVGElement[] {
    const out: SVGElement[] = [];
    let holder: SVGElement | undefined;
    for (const figure of figures) {
      if (!holderLook(figure)) holder = undefined;
      if (figure.el === "stamp") {
        const look = figure.look ?? "thing";
        out.push(this.stamp({ look, box: figure.box, figures: figure.figures }));
      } else if (holderLook(figure)) {
        if (holder === undefined) {
          holder = this.el("g", "holder", {});
          out.push(holder);
        }
        holder.append(this.figure(figure));
      } else {
        out.push(this.figure(figure));
      }
    }
    return out;
  }
}
