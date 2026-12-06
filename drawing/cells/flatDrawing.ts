// The flat panel of cells as SVG in the widget's document: the sheet from straight above with its
// things, under it the strip with ▶ and Pip's box, and what the state lays over them — the arrows
// put, the figure, a count's numbers, the ring of the cell chosen —; what the tutor and a lesson's
// step show — the highlights, the cells' names, the way and the answer of a goal of things, the
// solver's marks, and its lines under the panel —; the arrow of the strip chosen and the keys'
// cursor, marked over the panel; and the learner's taps and keys as moves. What lies where is
// worked out in flat.ts and the modules it names, what a touch means in flatGesture.ts, what is
// shown in flatShowing.ts; the document, its touch, keys and camera are the panel's every kind
// shares, panelDrawing.ts; this module lays what is the panel's own. Nothing moves, so no tap
// changes a box or the height.
import type { Move, Scene } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Answers, Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import { placed } from "../line/thing.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { type FlatLayout, flatLayout, flatParts, flatShown } from "./flat.js";
import { flatMarks, hit, markBox, type Tap, tap, tapOn, targets, writes } from "./flatGesture.js";
import { type FlatShowing, joined, shownFigures, shownLines } from "./flatShowing.js";
import { arrowPart } from "./flatStrip.js";
import type { Stamp } from "./flatThings.js";
import { layerKeeper, type Showings, type Shown } from "./showing.js";
import { flatTapSaid, flatWords } from "./text.js";

type Seen = View<Scene, State, Move>;

export class FlatDrawing
  extends ShowingPanelDrawing<Scene, State, Move, FlatLayout, FlatShowing>
  implements Omit<Showings, "turn">
{
  /** The arrow of the strip chosen, by its place, until a new state or a tap lets it go. */
  #arrow: number | null = null;
  /** Whether each cell's name is written in it, until clear. */
  #names = false;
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

  override clear(): void {
    this.#names = false;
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
    return flatParts(view.scene, view.state, l, this.lang);
  }

  protected reach(view: Seen, l: FlatLayout): readonly string[] {
    return targets(view.scene, l).map((t) => t.id);
  }

  // Every new state — the tap that filled the arrow, an undo, the tutor's move — lets the arrow
  // chosen go, and so does a new scene.
  protected turned(_scene: boolean, state: boolean): void {
    if (state) this.#arrow = null;
  }

  // The labels and the caption are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  protected tapped(view: Seen, l: FlatLayout, from: Point, to: Point): void {
    this.focusOn(hit(view.scene, l, to)?.id);
    this.#tap(view, l, tap(view.scene, l, from, to, this.#arrow));
  }

  protected entered(view: Seen, l: FlatLayout, focus: number): void {
    const target = targets(view.scene, l)[focus];
    if (target !== undefined) this.#tap(view, l, tapOn(target, this.#arrow));
  }

  protected escaped(): boolean {
    if (this.#arrow === null) return false;
    this.#arrow = null;
    this.say("");
    this.lay();
    return true;
  }

  // A tap on a target: its move played, or the arrow it chooses, and what the panel says of it.
  #tap(view: Seen, l: FlatLayout, next: Tap | undefined): void {
    if (next === undefined) return;
    this.#arrow = next.arrow;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    const refused = taken === undefined || taken.ok ? undefined : taken.reason;
    const chosen = next.arrow === null ? undefined : arrowPart(next.arrow);
    const label = this.shown(view, l).find((p) => p.id === chosen)?.label ?? "";
    this.say(flatTapSaid(next, label, refused, this.lang));
    this.lay();
  }

  // Figures of a square of 100 by 100, scaled to their box under the class of their look.
  #stamp(stamp: Stamp): SVGElement {
    const { box } = stamp;
    const group = this.el("g", stamp.look, {
      transform: placed({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, box.width),
    });
    group.append(...stamp.figures.map((drawn) => this.figure(drawn)));
    return group;
  }

  protected draw(view: Seen, l: FlatLayout, cursor: string | undefined): Laid {
    const w = flatWords(this.lang);
    const { scene, state } = view;
    const over = flatShown(scene, state, l);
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
      label: w.panel(scene.sheet.rows, scene.sheet.cols),
      keys: w.keys(writes(scene, l)),
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.#stamp(stamp)),
        ...(box === null ? [] : [this.caption("flat-caption", box.caption, w.box)]),
        // A mark on the sheet lies under what the state lays, so no ring hides Pip's finger or a
        // count's number; one on the strip, ▶ or Pip's box over it, where ▶ would hide it.
        ...shown.under.map((drawn) => this.figure(drawn)),
        ...over.stamps.map((stamp) => this.#stamp(stamp)),
        ...over.figures.map((drawn) => this.figure(drawn)),
        ...shown.over.map((drawn) => this.figure(drawn)),
        ...this.marked(flatMarks(this.#arrow, cursor), this.boxes(view, l), (mark, part) =>
          markBox(mark, part, l),
        ),
      ],
    };
  }
}
