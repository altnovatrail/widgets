// The flat panel of cells as SVG in the widget's document: the sheet from straight above with its
// things and its walls, under it the strip with ▶ and Pip's box and the rows of a task's options,
// the pieces under them, and what the state lays over them — the arrows put, the walkers, the
// figures laid, a count's numbers, the ring of the cell or of the option chosen —; what the tutor
// and a lesson's step show — the highlights, the cells' names, the way and the answer of a goal of
// things, the solver's marks, and its lines under the panel —; the arrow of the strip or the piece
// chosen and the keys' cursor, marked over the panel; and the learner's taps and keys as moves.
// What lies where is worked out in flat.ts and the modules it names, what a touch means in
// flatGesture.ts, what is shown in flatShowing.ts; the document, its touch, keys and camera are the
// panel's every kind shares, panelDrawing.ts; this module lays what is the panel's own. Nothing
// moves — a walker is laid at once on its next cell —, so no tap changes the height, and none a
// box but a piece's, which its turn in its slot lays anew.
import type { Move, Scene } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Answers, Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import { cursorSaid, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { type FlatLayout, flatLayout, flatParts, flatShown } from "./flat.js";
import {
  flatMarks,
  hit,
  markBox,
  piecesAt,
  type Tap,
  tap,
  tapOn,
  targets,
  writes,
} from "./flatGesture.js";
import { HELD_NONE, type Held } from "./flatPieces.js";
import { type FlatShowing, joined, shownFigures, shownLines } from "./flatShowing.js";
import { arrowPart } from "./flatStrip.js";
import { layerKeeper, type Showings, type Shown } from "./showing.js";
import { flatPanelSaid, flatTapSaid, flatWords } from "./text.js";

type Seen = View<Scene, State, Move>;

export class FlatDrawing
  extends ShowingPanelDrawing<Scene, State, Move, FlatLayout, FlatShowing>
  implements Omit<Showings, "turn">
{
  /** The arrow of the strip chosen, by its place, until a new state or a tap lets it go. */
  #arrow: number | null = null;
  /**
   * The piece chosen, until a new state, and how each piece lies in its slot, until a new scene:
   * the panel's own, which no state keeps.
   */
  #held: Held = HELD_NONE;
  /** Whether each cell's name is written in it, until clear. */
  #names = false;
  /** The lesson's step, with the fork's option it played, that the view last shown laid. */
  #step: string | undefined;
  /** The solver's lines, said under the panel, where a lesson's step or the tutor asks them. */
  readonly #lines: HTMLElement;
  readonly #layer = layerKeeper<State>();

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

  // The solver's lines lie under the sheet and the strip, so none moves a cell or an arrow.
  protected override below(): readonly HTMLElement[] {
    return [this.#lines];
  }

  protected laidOut(scene: Scene, width: number): FlatLayout {
    return flatLayout(scene, width);
  }

  protected shown(view: Seen, l: FlatLayout): readonly StagePart[] {
    return flatParts(view.scene, view.state, l, this.lang, this.#held, this.showing(view));
  }

  protected reach(view: Seen, l: FlatLayout): readonly string[] {
    return targets(view.scene, l).map((t) => t.id);
  }

  // Every new state — the tap that filled the arrow or laid the piece, an undo, the tutor's move
  // — lets the arrow and the piece chosen go, and so does a lesson's step, which may lay the state
  // that stood with no new version, and a new scene, whose pieces lie again as it draws them.
  protected turned(scene: boolean, state: boolean): void {
    const lesson = this.view?.lesson;
    const step = lesson === undefined ? "" : `${lesson.step}:${lesson.option ?? ""}`;
    const stepped = this.#step !== undefined && step !== this.#step;
    this.#step = step;
    if (state || stepped) this.#arrow = null;
    if (scene) this.#held = HELD_NONE;
    else if (state || stepped) this.#held = { ...this.#held, piece: null };
  }

  // The labels and the caption are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  protected tapped(view: Seen, l: FlatLayout, from: Point, to: Point): void {
    this.focusOn(hit(view.scene, l, to)?.id);
    this.#tap(view, l, tap(view.scene, l, from, to, this.#arrow, this.#holding(view)));
  }

  protected entered(view: Seen, l: FlatLayout, focus: number): void {
    const target = targets(view.scene, l)[focus];
    if (target === undefined) return;
    this.#tap(view, l, tapOn(target, this.#arrow, piecesAt(view.scene, l, this.#holding(view))));
  }

  protected escaped(): boolean {
    if (this.#arrow === null && this.#held.piece === null) return false;
    // The shell is owed the part of a piece let go, which says it is chosen no more.
    if (this.#held.piece !== null) this.owed = true;
    this.#arrow = null;
    this.#held = { ...this.#held, piece: null };
    this.say("");
    this.lay();
    return true;
  }

  #holding(view: Seen): { readonly state: State; readonly held: Held } {
    return { state: view.state, held: this.#held };
  }

  // A tap on a target: its move played, or the arrow or the piece it chooses, or the piece turned
  // in its slot — the shell is owed the piece's part, its look and its box —, and what the panel
  // says of it.
  #tap(view: Seen, l: FlatLayout, next: Tap | undefined): void {
    if (next === undefined) return;
    this.#arrow = next.arrow;
    if (next.held !== undefined) this.#held = next.held;
    if (next.said === "turned" || next.said === "piece") this.owed = true;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    const refused = taken === undefined || taken.ok ? undefined : taken.reason;
    const chosen = next.about ?? (next.arrow === null ? undefined : arrowPart(next.arrow));
    const part = this.shown(view, l).find((p) => p.id === chosen);
    const piece = l.pieces?.slots.find((slot) => slot.piece.part === next.about)?.piece;
    this.say(
      flatTapSaid(
        next,
        piece === undefined ? (part?.label ?? "") : cursorSaid(part),
        refused,
        this.lang,
        (piece?.ways.length ?? 0) > 1,
      ),
    );
    this.lay();
  }

  protected draw(view: Seen, l: FlatLayout, cursor: string | undefined): Laid {
    const w = flatWords(this.lang);
    const { scene, state } = view;
    const over = flatShown(scene, state, l, this.#held);
    const picked = this.#held.piece === null ? undefined : l.pieces?.slots[this.#held.piece];
    const box = l.strip?.box ?? null;
    const asked = {
      lesson: view.lesson,
      showing: this.showing(view),
      highlights: this.highlights,
      names: this.#names,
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
    return {
      label: flatPanelSaid(
        l.cells.length === 0 ? null : scene.sheet,
        l.pieces?.slots.length ?? 0,
        this.lang,
      ),
      keys: w.keys(writes(scene, l), l.pieces?.lays === true),
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        ...(box === null ? [] : [this.caption("flat-caption", box.caption, w.box)]),
        // A mark on the sheet lies under what the state lays, so no ring hides Pip's finger or a
        // count's number; one on the strip, ▶ or Pip's box over it, where ▶ would hide it.
        ...shown.under.map((drawn) => this.figure(drawn)),
        ...over.stamps.map((stamp) => this.stamp(stamp)),
        ...over.figures.map((drawn) => this.figure(drawn)),
        ...shown.over.map((drawn) => this.figure(drawn)),
        ...this.marked(
          flatMarks(this.#arrow, cursor, picked?.piece.part),
          this.boxes(view, l),
          (mark, part) => markBox(mark, part, l),
        ),
      ],
    };
  }
}
