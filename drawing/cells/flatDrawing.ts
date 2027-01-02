// The flat panel of cells as SVG in the widget's document: the sheet from straight above with its
// things and its walls, under it the strip with ▶ and the row of options, or the row of options of things under a
// square to fill with its frames of a sum, the rows of a task's options, the pieces under them,
// and what the state lays over them — the arrows put, the things put, a cell's candidates, the
// walkers, the figures laid, a count's numbers, the ring of the cell or of the option chosen —;
// what the tutor and a lesson's step show — the highlights, the cells' names, the way and the
// answer of a goal of things, the parts of the sheet tinted, the card as the goal lays it, faded
// beside the card, the solver's marks, and its lines under the panel —; the arrow of the strip,
// the cell of a square or the piece chosen and the keys' cursor, marked over the panel; and the
// learner's taps and keys as moves.
// What lies where is worked out in flat.ts and the modules it names, what a touch means in
// flatGesture.ts, what is shown in flatShowing.ts; the document, its touch, keys and camera are the
// panel's every kind shares, panelDrawing.ts; this module lays what is the panel's own. Nothing
// moves but the card and the figure of an option's strip as a fork walks it, a cell at a time — any
// other walker is laid at once on its next cell —, so no tap changes the height,
// and none a box but a piece's, which its turn in its slot lays anew, and the card's squares and
// marks, which its turn or its mirror lays where they lie now, turning it as a whole in a piece's
// time first.
import type { Move, Scene } from "../../kinds/cells/kind.js";
import { leafPart, parts } from "../../kinds/cells/parts.js";
import { PILE } from "../../kinds/cells/pile.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Answers, Change, Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import { cursorSaid, eased, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { type FlatLayout, flatLayout, flatParts, flatShown } from "./flat.js";
import { pictureMotion, pictureSaid } from "./flatAlone.js";
import {
  CARD_MS,
  type CardMotion,
  cardCentre,
  cardMotion,
  cardOf,
  cardTransform,
  lieIn,
} from "./flatCard.js";
import { bounced, type SideTapped } from "./flatCuts.js";
import { aimOf, type TreeAim, type TreeHeld, treeHeld, treeOf } from "./flatFactors.js";
import {
  belowFloor,
  type Glide,
  givenWay,
  glideOf,
  WALK_MS,
  walkedOut,
  walkersOf,
  walkMs,
} from "./flatFigure.js";
import {
  fills,
  flatMarks,
  gathers,
  markBox,
  onTarget,
  piecesAt,
  refusesTap,
  type Target,
  tapOn,
  targets,
  writes,
} from "./flatGesture.js";
import { toUndo, unfoldFigures } from "./flatPaper.js";
import { HELD_NONE, type Held, refusalOn } from "./flatPieces.js";
import { pileWords } from "./flatPile.js";
import { type FlatShowing, joined, shownFigures, shownLines } from "./flatShowing.js";
import { arrowPart, stripOf, undoesCommands } from "./flatStrip.js";
import type { Stamp } from "./flatThings.js";
import { layerKeeper, type Showings, type Shown } from "./showing.js";
import { flatPanelSaid, flatTapRefused, flatTapSaid, flatWords, refusal } from "./text.js";

type Seen = View<Scene, State, Move>;

/**
 * The arrow of the strip chosen, by its place, the cell of a square chosen, by its name, or the
 * piece chosen, by its slot; a leaf of a tree of factors chosen stands where the cell does, by its
 * part.
 */
type Chosen = {
  readonly arrow: number | null;
  readonly blank: string | null;
  readonly piece: number | null;
};

export class FlatDrawing
  extends ShowingPanelDrawing<Scene, State, Move, FlatLayout, Target, Chosen, FlatShowing>
  implements Omit<Showings, "turn">
{
  /** How each piece lies in its slot, until a new scene: the panel's own, which no state keeps. */
  #ways: Held["ways"] = HELD_NONE.ways;
  /** How a tree of factors and its trays stand, until a new scene: the panel's own too. */
  #tree: TreeHeld | undefined;
  /** What the last tap told of the move it plays on the tree. */
  #aim: TreeAim = {};
  /** The side the last tap cut or mended, whose bounce plays nothing. */
  #sideTapped: SideTapped | undefined;
  /** Whether each cell's name is written in it, until clear. */
  #names = false;
  /** The solver's lines, said under the panel, where a lesson's step or the tutor asks them. */
  readonly #lines: HTMLElement;
  readonly #layer = layerKeeper<State>();
  /** How the card moves from the state before, while it does. */
  #turning: CardMotion;
  /** Whether the motion under way is the walk of an option's strip. */
  #walking = false;
  /** The state the motion under way leaves, where a picture of its own moves. */
  #from: State | undefined;
  /** The walker the motion under way takes to its next cell. */
  #glide: Glide | undefined;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "flat", joined);
    this.#lines = doc.createElement("p");
    this.#lines.className = "solver";
    this.#lines.hidden = true;
  }

  names(): void {
    this.#names = true;
    this.lay();
  }

  solver(shown: Shown, answers: Answers<State, Move>, version: number): void {
    this.shows({ solver: { answers, shows: new Set([shown]) } }, version);
  }

  // What the tutor shows of the pieces their parts say, so the shell is owed word of each showing.
  override shows(showing: FlatShowing, version: number): void {
    if (version === this.view?.version) this.owed = true;
    super.shows(showing, version);
  }

  override clear(): void {
    this.#names = false;
    this.owed = true;
    super.clear();
  }

  /** A stamp as the panel lays any, its figures mirrored and turned within it where it asks. */
  protected override stamp(stamp: Stamp): SVGElement {
    const group = super.stamp(stamp);
    if (stamp.within !== undefined) {
      group.setAttribute("transform", `${group.getAttribute("transform") ?? ""} ${stamp.within}`);
    }
    return group;
  }

  // A board of pieces, a walker and a strip keep a line under the panel for why a tap is refused.
  protected override refuses(scene: Scene): boolean {
    const l = this.layout;
    return l !== undefined && refusesTap(scene, l);
  }

  // A picture of its own says longer refusals than one row holds on a phone.
  protected override barWords(scene: Scene): readonly string[] {
    return pictureSaid(scene, this.lang)?.refusals ?? [];
  }

  protected override undoes(scene: Scene): boolean {
    return undoesCommands(scene);
  }

  // The solver's lines lie under the sheet and the strip, so none moves a cell or an arrow.
  protected override below(): readonly HTMLElement[] {
    return [this.#lines];
  }

  // The card turns, or turns over, from how it lay before, in a piece's time; the figure of an
  // option's strip walks it cell by cell, and a walker of the scene glides to its next cell.
  protected override motion(before: Seen, view: Seen, _change: Change<Move>): number {
    this.#turning =
      cardOf(view.scene) === undefined
        ? undefined
        : cardMotion(lieIn(before.state), lieIn(view.state));
    this.#from = before.state;
    const pictured = pictureMotion(view.scene, before.state, view.state);
    if (pictured > 0) return pictured;
    const walks = walkMs(view.scene, before.state, view.state);
    this.#walking = walks > 0;
    this.#glide = glideOf(view.scene, before.state, view.state);
    if (this.#turning !== undefined) return CARD_MS;
    return this.#glide === undefined ? walks : WALK_MS.cell;
  }

  protected override buttons(scene: Scene): readonly string[] {
    return parts(scene).flatMap((part) =>
      ["play", "turn", "unfold", "split", "button"].includes(part.of) ? [part.id] : [],
    );
  }

  // A lesson's step may hide the row of options or its things, an option and a piece.
  protected laidOut(scene: Scene, width: number, hidden: readonly string[]): FlatLayout {
    return flatLayout(scene, width, hidden);
  }

  protected shown(view: Seen, l: FlatLayout): readonly StagePart[] {
    return flatParts(
      view.scene,
      view.state,
      l,
      this.lang,
      this.#held(view),
      this.showing(view),
      this.#laidBy(view),
    );
  }

  protected reach(view: Seen, l: FlatLayout): readonly Target[] {
    return targets(view.scene, l, view.state, this.#held(view));
  }

  // A leaf of a pile takes a touch within its shape, not its box.
  protected override holds(target: Target, p: Point): boolean {
    return onTarget(target, p);
  }

  // A new scene lays its pieces again as it draws them.
  protected turned(scene: boolean): void {
    if (!scene) return;
    this.#ways = HELD_NONE.ways;
    this.#tree = undefined;
    this.#aim = {};
    this.#sideTapped = undefined;
  }

  // The labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  /** The state a lesson's step laid, its fork's option chosen; undefined outside a lesson. */
  #laidBy({ lesson }: Seen): State | undefined {
    return lesson?.option === undefined
      ? lesson?.position
      : (lesson.fork.find((f) => f.option === lesson.option)?.state ?? lesson.position);
  }

  // The arrow back beside the button of paper: the shell takes the last move back, no further than
  // the step laid the paper, and the keys' cursor stays on the arrow, whatever targets come back. A
  // widget resumed has no moves to take back one by one: the paper goes back to where the step, or
  // the scene, laid it.
  #back(view: Seen, target: Target): void {
    const undone =
      toUndo(view.scene, view.state, this.#laidBy(view)) &&
      (this.surface.undo() || this.surface.reset());
    if (undone) this.refocus(target.id);
    this.tell(undone ? "" : refusal("no-undo", this.lang), !undone);
    this.lay();
  }

  // What the panel holds of the pieces: the piece chosen and how each lies in its slot; and how the
  // tree of factors stands, which follows the state from how it stood.
  #held({ scene, state }: Seen): Held {
    const piece = { piece: this.chosen?.piece ?? null, ways: this.#ways };
    const tree = treeOf(scene);
    if (tree === undefined) return piece;
    const before = this.#tree;
    this.#tree = treeHeld(tree, state, before, this.#aim);
    if (this.#tree !== before) this.#aim = {};
    return { ...piece, tree: this.#tree };
  }

  // A tap on a target: its move played, or the arrow, the cell or the piece it chooses, or the piece turned
  // in its slot — the shell is owed the piece's part, its look and its box —, and what the panel
  // says of it.
  protected entered(view: Seen, l: FlatLayout, target: Target): void {
    if ("back" in target) {
      this.#back(view, target);
      return;
    }
    const now = performance.now();
    if ("side" in target && bounced(this.#sideTapped, target.side, now)) return;
    this.#sideTapped = undefined;
    const holding = { state: view.state, held: this.#held(view) };
    const before = this.chosen?.blank ?? null;
    const next = tapOn(
      target,
      this.chosen?.arrow ?? null,
      piecesAt(view.scene, l, holding),
      before,
    );
    const slot = next.held === undefined ? holding.held.piece : next.held.piece;
    const blank = next.blank ?? null;
    if (next.held !== undefined) this.#ways = next.held.ways;
    this.chosen =
      next.arrow === null && slot === null && blank === null
        ? undefined
        : { arrow: next.arrow, blank, piece: slot };
    if (next.said === "turned" || next.said === "piece") this.owed = true;
    // Read before the move is played: after it, the parts of the view before would have the tree held
    // as it stood then, and the order the tap told would be lost.
    const parts = this.shown(view, l);
    // The tap tells which of two equal leaves or trays its move meant, once the move is taken.
    this.#aim =
      next.move !== undefined && ("plays" in target || "tray" in target)
        ? aimOf(target, before, holding.held.tree)
        : {};
    // A step back past the way the lesson's step laid is refused here: the tutor's handle is not.
    const laid = this.#laidBy(view);
    const floored = next.move !== undefined && belowFloor(view.scene, view.state, laid, next.move);
    const taken =
      next.move === undefined
        ? undefined
        : floored
          ? { ok: false as const, reason: "trail-start" }
          : this.surface.play(next.move);
    if (taken?.ok !== true) this.#aim = {};
    if ("side" in target && taken?.ok === true) this.#sideTapped = { side: target.side, at: now };
    // Where the step's walk is the whole trail, a step on and a step back would send to each other.
    const ended =
      taken !== undefined &&
      !taken.ok &&
      ["trail-start", "trail-end"].includes(taken.reason) &&
      walkedOut(view.scene, view.state, laid);
    const refused =
      taken === undefined || taken.ok
        ? undefined
        : ended
          ? "trail-done"
          : refusalOn(view.scene, taken.reason, next.move);
    const chosen =
      next.about ?? next.blank ?? (next.arrow === null ? undefined : arrowPart(next.arrow));
    const part = parts.find((p) => p.id === chosen);
    const piece = l.pieces?.slots.find((slot) => slot.piece.part === next.about)?.piece;
    const words = flatTapSaid(
      next,
      piece === undefined ? (part?.label ?? "") : cursorSaid(part),
      refused,
      this.lang,
      (piece?.ways.length ?? 0) > 1,
      stripOf(view.scene)?.faces !== undefined,
    );
    this.tell(words, flatTapRefused(next, refused));
    this.lay();
  }

  protected draw(view: Seen, l: FlatLayout, cursor: string | undefined): Laid {
    const w = flatWords(this.lang);
    const { scene, state } = view;
    const tree = treeOf(scene);
    const held = this.#held(view);
    const showing = this.showing(view);
    const walked = this.#walking ? (this.moving ?? 1) : 1;
    const share = this.moving;
    const gliding =
      this.#glide === undefined || share === undefined
        ? undefined
        : { ...this.#glide, share: eased(share) };
    const picture = l.picture?.shown(
      state,
      this.lang,
      share === undefined || this.#from === undefined ? undefined : { state: this.#from, share },
    );
    const over = flatShown(scene, state, l, held, showing, walked, gliding, this.lang);
    const picked = held.piece === null ? undefined : l.pieces?.slots[held.piece];
    const asked = {
      lesson: view.lesson,
      showing,
      highlights: this.highlights,
      names: this.#names,
      tree: held.tree,
      given: new Set(givenWay(walkersOf(scene, state, walked)).keys()),
      ...(l.pile !== null && typeof state[PILE] === "string"
        ? { chosen: leafPart(state[PILE]) }
        : {}),
    };
    const lines = shownLines(
      scene,
      state,
      asked,
      (held, layers) => this.#layer(view, held, layers),
      this.lang,
    );
    this.#lines.textContent = lines.join(" — ");
    this.#lines.hidden = lines.length === 0;
    const shown = shownFigures(scene, l, this.shown(view, l), asked);
    // The card is drawn as it lies at the end, turned back as a whole by the way still to go.
    const turning = cardTransform(this.#turning, this.moving ?? 1, cardCentre(l.sheet));
    const card = this.el("g", "flat-card", turning === undefined ? {} : { transform: turning });
    card.append(
      ...over.card.figures.map((drawn) => this.figure(drawn)),
      ...over.card.stamps.map((stamp) => this.stamp(stamp)),
    );
    return {
      label:
        pictureSaid(scene, this.lang)?.panel ??
        (tree === undefined
          ? flatPanelSaid(
              l.cells.length === 0 ? null : scene.sheet,
              l.pieces?.slots.length ?? 0,
              this.lang,
              l.pile?.leaves.length ?? 0,
            )
          : w.factors.panel(tree.number, tree.trays)),
      keys: w.keys(writes(scene, l), l.pieces?.lays === true, fills(scene, l), gathers(scene)),
      figures: [
        card,
        // The tutor's tints of the parts lie on the cells' squares, under the walls and the things.
        ...l.figures.slice(0, l.ground).map((drawn) => this.figure(drawn)),
        ...shown.tints.map((drawn) => this.figure(drawn)),
        ...l.figures.slice(l.ground).map((drawn) => this.figure(drawn)),
        ...pileWords(l.pile, this.lang).map((drawn) => this.figure(drawn)),
        ...unfoldFigures(scene, state, l.unfold, this.lang, this.#laidBy(view)).map((drawn) =>
          this.figure(drawn),
        ),
        // the finger's way lies on the cells and the walls, under the things it passes.
        ...over.way.map((drawn) => this.figure(drawn)),
        // A pile's leaves, and what clear cards show, lie on the cells under the marks.
        ...(picture ?? []).map((drawn) =>
          drawn.room === undefined ? this.figure(drawn) : this.roomed(drawn, drawn.room),
        ),
        ...over.laid.figures.map((drawn) => this.figure(drawn)),
        ...over.laid.stamps.map((stamp) => this.stamp(stamp)),
        ...over.things.map((stamp) => this.stamp(stamp)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        // A mark on the sheet lies under what the state lays, so no ring hides the finger or a
        // count's number; one on the strip, ▶ or the row of options over it, where ▶ would hide it.
        ...shown.under.map((drawn) => this.figure(drawn)),
        ...over.stamps.map((stamp) => this.stamp(stamp)),
        ...over.figures.map((drawn) => this.figure(drawn)),
        ...over.holes.map((stamp) => this.stamp(stamp)),
        ...shown.over.map((drawn) => this.figure(drawn)),
        ...shown.result.figures.map((drawn) => this.figure(drawn)),
        ...shown.result.stamps.map((stamp) => this.stamp(stamp)),
        ...this.marked(
          flatMarks(
            this.chosen?.arrow ?? null,
            cursor,
            picked?.piece.part ?? this.chosen?.blank ?? undefined,
          ),
          this.boxes(view, l),
          (mark, part) => markBox(mark, part, l),
        ),
      ],
    };
  }
}
