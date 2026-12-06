// The panel of balance as SVG in the widget's document: the balances with their things, the options
// as pills, the row of the chain with the things its places hold, or rows of shapes and numbers with
// their beams and Pip's box, each shape's number written in it and what is taken off struck; the
// option chosen, the thing supposed with the balances that break it, the place chosen, the number
// and the shape chosen, and the "=" of a tipped row, marked over the panel; the
// learner's taps and keys as moves; and the marks of a lesson's step, the tutor's highlights and
// the keys' cursor; and the solver's showings the tutor asks for — the lower pans and the option
// that answers ringed, the chain laid faded on the row, on rows the shapes' numbers and the number
// asked written in the solver's colour. What lies where and what a touch means is
// worked out in layout.ts, rows.ts, picture.ts, gesture.ts, rowGesture.ts, showing.ts,
// rowShowing.ts and answer.ts; the document, its touch, keys and camera are the panel's every kind
// shares, panelDrawing.ts; this module lays what is the kind's own.
import type { Move, Scene, State } from "../../kinds/balance/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Box, Point } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import { placed as placedAt } from "../line/thing.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import {
  joined,
  type Showing,
  type Showings,
  showingMarks,
  shownItems,
  shownRow,
} from "./answer.js";
import { hit, type Tap, tap, tapOn, targets } from "./gesture.js";
import { type Layout, layout, placed } from "./layout.js";
import { rowFigures, type Shown, shownFigures } from "./picture.js";
import { drawnItems, type RowsHeld, rowMarks, rowStrokes, rowsHeldOf } from "./rowShowing.js";
import { heldOf, markBox, panelMarks, partBoxes, rowThings, shownParts } from "./showing.js";
import { said, tapSaid } from "./text.js";

type Seen = View<Scene, State, Move>;

export class BalanceDrawing
  extends ShowingPanelDrawing<Scene, State, Move, Layout, Showing>
  implements Showings
{
  /** The place of the row chosen, from 1, until a new state or a tap lets it go. */
  #place: number | null = null;
  /** On rows of shapes, the shape chosen, every copy of it, until a new state or a tap lets it go. */
  #shape: string | null = null;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "balance", joined);
  }

  // The options' words where the scene gives none are the interface's, so the panel is laid in
  // the language.
  protected laidOut(scene: Scene, width: number): Layout {
    return layout(scene, width, this.lang);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return shownParts(view.scene, view.state, l, this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly string[] {
    return targets(view.scene, l).map((t) => t.id);
  }

  // A new scene, and every new state — the tap that filled the place, an undo, the tutor's move —,
  // lets the place chosen go, and the shape chosen.
  protected turned(_scene: boolean, state: boolean): void {
    if (!state) return;
    this.#place = null;
    this.#shape = null;
    this.unshown();
  }

  protected override spoken(): void {
    this.relay();
    this.owed = true;
  }

  protected tapped(view: Seen, l: Layout, from: Point, to: Point): void {
    this.focusOn(hit(view.scene, l, to)?.id);
    this.#tap(tap(view.scene, l, from, to, this.#place, this.#shape));
  }

  protected entered(view: Seen, l: Layout, focus: number): void {
    const target = targets(view.scene, l)[focus];
    if (target !== undefined) this.#tap(tapOn(view.scene, target, this.#place, this.#shape));
  }

  protected escaped(): boolean {
    if (this.#place === null && this.#shape === null) return false;
    this.#tap({ place: null, shape: null });
    return true;
  }

  // A tap on a target: its move played, or the place it chooses and what the panel says of it.
  #tap(next: Tap | undefined): void {
    if (next === undefined) return;
    this.#place = next.place;
    this.#shape = next.shape ?? null;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    this.say(tapSaid(next, taken?.ok ?? true, this.lang));
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const scene = view.scene;
    const held = heldOf(scene, view.state);
    const showing = this.showing(view);
    const rowsHeld = l.rows === null ? undefined : rowsHeldOf(scene, view.state);
    const marks = [
      ...(showing === undefined ? [] : showingMarks(showing)),
      ...(l.rows === null ? [] : rowMarks(l.rows, rowsHeld as RowsHeld, this.#shape)),
      ...panelMarks(scene, held, this.#place, view.lesson, this.highlights, cursor),
    ];
    const [label, keys] = l.rows === null ? [w.panel, w.keys] : [w.rows, w.rowKeys];
    const out: SVGElement[] = l.figures.map((drawn) => this.figure(drawn));
    for (const thing of [...placed(l), ...rowThings(scene, held, l)]) {
      out.push(this.#thing(thing.shown, thing.box));
    }
    for (const told of showing === undefined ? [] : shownRow(scene, held, showing, l)) {
      const p = told.place;
      const ground = { x: p.x + 1, y: p.y + 1, width: p.width - 2, height: p.height - 2 };
      out.push(
        this.rect("told-ground", ground, p.width / 6 - 1),
        this.#thing(told.shown, told.box, "thing told"),
      );
    }
    if (l.rows !== null) {
      for (const item of drawnItems(scene, l.rows, rowsHeld as RowsHeld)) {
        out.push(this.#group(rowFigures(item.shown), item.box, `thing ${item.look}`.trim()));
      }
      const told =
        showing === undefined ? [] : shownItems(scene, l.rows, rowsHeld as RowsHeld, showing);
      for (const item of told) {
        out.push(
          this.rect("told-ground", item.box),
          this.#group(rowFigures(item.shown), item.box, `thing value ${item.look}`.trim()),
        );
      }
      out.push(...rowStrokes(scene, l.rows, rowsHeld as RowsHeld).map((d) => this.figure(d)));
    }
    for (const option of l.options) out.push(...option.lines.map((drawn) => this.figure(drawn)));
    out.push(
      ...this.marked(marks, partBoxes(scene, l, this.lang), (mark, box) =>
        markBox(mark.id, box, mark.kind),
      ),
    );
    return { label, keys, figures: out };
  }

  // A thing drawn in its square of 100 scaled to its box.
  #thing(shown: Shown, box: Box, className = "thing"): SVGElement {
    return this.#group(shownFigures(shown), box, className);
  }

  // Figures of a square of 100 scaled to a box.
  #group(figures: readonly Drawn[], box: Box, className: string): SVGElement {
    const g = this.el("g", className, {
      transform: placedAt({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, box.width),
    });
    g.append(...figures.map((drawn) => this.figure(drawn)));
    return g;
  }
}
