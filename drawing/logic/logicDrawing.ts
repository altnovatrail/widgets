// The panel of logic as SVG in the widget's document: the row of places, the table, the line of
// pairs and Pip's box with its caption, the scene's own words each kept to its room; what the state
// lays over them — a member a fill put in a slot, a supposition's pairs and what follows from them
// faded, the bar's line —; the parts a supposition breaks, the item chosen and the slot chosen,
// marked over the panel; the learner's taps and keys as moves; and the marks of a lesson's step,
// the tutor's highlights and the keys' cursor. What lies where and what a touch means is worked out
// in layout.ts, picture.ts, gesture.ts and showing.ts; the document, its touch, keys and camera are
// the panel's every kind shares, panelDrawing.ts; this module lays what is the kind's own. No
// state moves a part, so no tap changes a box or the height.
import type { Move, Scene, State } from "../../kinds/logic/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import { words } from "../line/shapes.js";
import { inPanel, type StagePart } from "../panel.js";
import { type Laid, PanelDrawing } from "../panelDrawing.js";
import { hit, type Tap, tap, tapOn, targets } from "./gesture.js";
import { captionOf, type Layout, layout, slotPart, type Written } from "./layout.js";
import { heldOf, markBox, panelMarks, shownParts, stateLaid } from "./showing.js";
import { said, tapSaid } from "./text.js";

type Seen = View<Scene, State, Move>;

export class LogicDrawing extends PanelDrawing<Scene, State, Move, Layout> {
  /** The slot chosen, by the member it stands for, until a new state or a tap lets it go. */
  #slot: string | null = null;
  /** The lesson's step, with the fork's option it played, that the view last shown laid. */
  #step = "";

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "logic");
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
  // lesson's step, which may lay the state that stood with no new version, let the slot chosen go.
  protected turned(_scene: boolean, state: boolean): void {
    const lesson = this.view?.lesson;
    const step = lesson === undefined ? "" : `${lesson.step}:${lesson.option ?? ""}`;
    if (state || step !== this.#step) this.#slot = null;
    this.#step = step;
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
    const over = stateLaid(scene, held, l, this.lang);
    const marks = panelMarks(scene, held, l, this.#slot, view.lesson, this.highlights, cursor);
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
        ...this.marked(marks, this.boxes(view, l), (mark, box) =>
          inPanel(markBox(mark.id, box, mark.kind), l),
        ),
      ],
    };
  }
}
