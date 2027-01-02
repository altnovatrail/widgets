// The drawing of a mode of bars written as a panel of modePanel.ts, as SVG in the widget's document:
// the taps and keys as moves, the button that takes a move back, the tutor's showing of the answer,
// the marks, and the line that says why a tap was refused. What lies where, what a tap plays and
// what every part says are the mode's; the rest is the panel every kind shares.
import type { Json } from "../../cores/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Size } from "../frame.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { type ModePanel, type ModeShowing, type ModeTarget, modeMarks } from "./modePanel.js";

export class ModeDrawing<
  Scene,
  State extends Json,
  Move extends Json,
  Layout extends Size,
> extends ShowingPanelDrawing<Scene, State, Move, Layout, ModeTarget<Move>, never, ModeShowing> {
  readonly #panel: ModePanel<Scene, State, Move, Layout>;

  constructor(doc: Document, surface: Surface<Move>, panel: ModePanel<Scene, State, Move, Layout>) {
    super(doc, surface, "bars", (_before, showing) => showing);
    this.#panel = panel;
  }

  // The panel is laid out by its state too, so never before a view came.
  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout {
    const { state } = this.view as View<Scene, State, Move>;
    return this.#panel.layout(scene, state, width, { lang: this.lang, hidden, hosted });
  }

  protected override buttons(scene: Scene): readonly string[] {
    return this.#panel.buttons(scene);
  }

  protected shown(view: View<Scene, State, Move>, l: Layout): readonly StagePart[] {
    return this.#panel.reported(l, view.scene, this.showing(view), this.lang);
  }

  protected reach(_view: View<Scene, State, Move>, l: Layout): readonly ModeTarget<Move>[] {
    return this.#panel.targets(l);
  }

  protected override refuses(scene: Scene): boolean {
    return this.barWords(scene).length > 0;
  }

  protected override barWords(scene: Scene): readonly string[] {
    return this.#panel.refusals(scene, this.lang);
  }

  protected turned(scene: boolean, state: boolean): void {
    if (!scene && state) this.relay();
  }

  // The lines are laid by their words' widths.
  protected override spoken(): void {
    this.owed = true;
    this.relay();
  }

  override shows(showing: ModeShowing, version: number): void {
    this.owed = true;
    super.shows(showing, version);
  }

  override clear(): void {
    if (this.view !== undefined && this.showing(this.view) !== undefined) this.owed = true;
    super.clear();
  }

  protected entered(view: View<Scene, State, Move>, _l: Layout, target: ModeTarget<Move>): void {
    if (target.move === null) {
      if (this.surface.undo()) this.say("");
      else this.refuse(this.#panel.refusal("no-undo", this.lang));
    } else {
      const taken = this.surface.play(target.move);
      if (taken.ok) this.#say(target);
      else this.refuse(this.#panel.refusal(taken.reason, this.lang, view.scene));
    }
    this.lay();
  }

  // What a tap did, to a screen reader: the look of the part the mode names for it.
  #say(target: ModeTarget<Move>): void {
    const [view, l] = [this.view, this.layout];
    if (view === undefined || l === undefined) return;
    const id = this.#panel.echoed(target, l);
    const part = this.shown(view, l).find((one) => one.id === id);
    if (part !== undefined) this.say([part.label, part.look].filter((w) => w !== "").join(", "));
  }

  protected draw(view: View<Scene, State, Move>, l: Layout, cursor: string | undefined): Laid {
    const { panel, keys } = this.#panel.said(this.lang);
    const showing = this.showing(view);
    const boxes = new Map([
      ...this.shown(view, l).map((part) => [part.id, part.box] as const),
      ...(this.#panel.ringed?.(l) ?? []),
    ]);
    const tapped = (move: Move) => this.#panel.tapped(move, l);
    const marks = modeMarks(tapped, showing, view.lesson, this.highlights, cursor);
    return {
      label: panel,
      keys,
      figures: [
        ...this.#panel
          .figures(l, showing)
          .map(({ drawn, room }) =>
            room === undefined ? this.figure(drawn) : this.roomed(drawn, room),
          ),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }
}
