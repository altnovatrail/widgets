// The panel of logic as SVG in the widget's document: the row of places, the table, the line of
// pairs and Pip's box with its caption, the scene's own words each kept to its room; what the state
// lays over them — a member a fill put in a slot, a supposition's pairs and what follows from them
// faded, the bar's line —; the parts a supposition breaks, the item chosen and the slot chosen,
// marked over the panel; the learner's taps and keys as moves; the marks of a lesson's step, the
// tutor's highlights and the keys' cursor; and the solver's showings — a step of the derivation
// with its line under the panel, and the answer. What lies where and what a touch means is worked
// out in layout.ts, picture.ts, gesture.ts, showing.ts and told.ts; the document, its touch, keys
// and camera are the panel's every kind shares, panelDrawing.ts; this module lays what is the
// kind's own. No state and no showing moves a part: a step's line stands under Pip's box, and the
// panel asks its height while it stands.
import type { Move, Scene, State } from "../../kinds/logic/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import { words } from "../line/shapes.js";
import { inPanel, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { hit, type Tap, tap, tapOn, targets } from "./gesture.js";
import { captionOf, type Layout, layout, slotPart, type Written } from "./layout.js";
import { heldOf, markBox, panelMarks, shownParts, stateLaid } from "./showing.js";
import { said, tapSaid } from "./text.js";
import { latest, type Showing, type Showings, toldLaid } from "./told.js";

type Seen = View<Scene, State, Move>;

export class LogicDrawing
  extends ShowingPanelDrawing<Scene, State, Move, Layout, Showing>
  implements Showings
{
  /** The slot chosen, by the member it stands for, until a new state or a tap lets it go. */
  #slot: string | null = null;
  /** The lesson's step, with the fork's option it played, that the view last shown laid. */
  #step = "";
  /** The line of a step the tutor shows, said under the panel. */
  readonly #line: HTMLElement;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "logic", latest);
    this.#line = doc.createElement("p");
    this.#line.className = "solver";
    this.#line.hidden = true;
  }

  // The step's line lies under Pip's box, so it moves no part.
  protected override below(): readonly HTMLElement[] {
    return [this.#line];
  }

  protected laidOut(scene: Scene, width: number): Layout {
    return layout(scene, width);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return shownParts(view.scene, view.state, l, this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly string[] {
    return targets(view.scene, l).map((t) => t.id);
  }

  // A new scene, every new state — the tap that filled the slot, an undo, the tutor's move — and a
  // lesson's step, which may lay the state that stood with no new version, let the slot chosen go;
  // a new scene takes the tutor's showings away, whatever its version.
  protected turned(scene: boolean, state: boolean): void {
    const lesson = this.view?.lesson;
    const step = lesson === undefined ? "" : `${lesson.step}:${lesson.option ?? ""}`;
    if (state || step !== this.#step) this.#slot = null;
    this.#step = step;
    if (scene) this.unshown();
  }

  // The labels, the caption and the bar's line are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // The keys' cursor goes where a tap landed, and stays where a touch was none.
  protected tapped(view: Seen, l: Layout, from: Point, to: Point): void {
    const next = tap(view.scene, l, from, to, this.#slot);
    if (next === undefined) return;
    this.focusOn(hit(view.scene, l, to)?.id);
    this.#tap(view, l, next);
  }

  protected entered(view: Seen, l: Layout, focus: number): void {
    const target = targets(view.scene, l)[focus];
    if (target !== undefined) this.#tap(view, l, tapOn(view.scene, target, this.#slot));
  }

  protected escaped(): boolean {
    const view = this.view;
    const l = this.layout;
    if (this.#slot === null || view === undefined || l === undefined) return false;
    this.#tap(view, l, { slot: null });
    return true;
  }

  // A tap on a target: its move played, or the slot it chooses and what the panel says of it.
  #tap(view: Seen, l: Layout, next: Tap): void {
    this.#slot = next.slot;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    const chosen = next.slot === null ? undefined : slotPart(next.slot);
    const label = this.shown(view, l).find((p) => p.id === chosen)?.label ?? "";
    this.say(tapSaid(next, label, taken?.ok ?? true, this.lang));
    this.lay();
  }

  // Words of the scene's own, or the bar's line, centred on their point and kept to their room.
  #written(w: Written): SVGElement {
    return this.roomed(words(w.look, w.at.x, w.at.y, w.size, w.text), w.room);
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const scene = view.scene;
    const held = heldOf(scene, view.state);
    const told = toldLaid(scene, held, l, this.showing(view), this.lang);
    const over = stateLaid(scene, held, l, this.lang, told.covered);
    const marks = [
      ...told.marks,
      ...panelMarks(scene, held, l, this.#slot, view.lesson, this.highlights, cursor),
    ];
    this.#line.textContent = told.line ?? "";
    this.#line.hidden = told.line === null;
    return {
      label: w.panel,
      keys: targets(scene, l).some((t) => "slot" in t) ? w.fillKeys : w.keys,
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        ...l.written.map((written) => this.#written(written)),
        this.caption("caption", captionOf(l), w.pip),
        ...over.figures.map((drawn) => this.figure(drawn)),
        ...over.stamps.map((stamp) => this.stamp(stamp)),
        ...over.written.map((written) => this.#written(written)),
        ...told.stamps.map((stamp) => this.stamp(stamp)),
        ...told.written.map((written) => this.#written(written)),
        ...told.figures.map((drawn) => this.figure(drawn)),
        ...this.marked(marks, this.boxes(view, l), (mark, box) =>
          inPanel(markBox(mark.id, box, mark.kind), l),
        ),
      ],
    };
  }
}
