// A picture that takes the whole panel of line as SVG in the widget's document: its figures, the
// marks of the tutor, of a lesson's step and of the solver round its parts, the solver's lines under
// it, and the learner's taps and keys as moves. What lies where is worked out in alone.ts and the
// modules it names; the document, its touch, keys, camera and refusals are the panel's every kind
// shares, panelDrawing.ts. Nothing moves but what a state lays anew.
import { aloneParts } from "../../kinds/line/aloneParts.js";
import type { Move, Scene } from "../../kinds/line/kind.js";
import type { State } from "../../kinds/line/line.js";
import type { Answers, Surface, View } from "../../shell/widget.js";
import type { Fitted } from "../cells/alonePicture.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, PanelDrawing } from "../panelDrawing.js";
import { allMarks, barLines, layerKeeper, type Shown, type Tutor } from "../solver.js";
import {
  type AloneLayout,
  aloneLayout,
  aloneMoveParts,
  alonePanel,
  aloneUndoes,
  stepPills,
} from "./alone.js";
import type { AloneTarget } from "./alonePicture.js";
import { aloneRefusals, aloneRefused, aloneWords } from "./aloneText.js";
import type { Showings } from "./showing.js";
import { text } from "./text.js";

type Seen = View<Scene, State, Move>;

/** The drawing, whose part chosen for the next tap is a number card. */
export class AloneDrawing
  extends PanelDrawing<Scene, State, Move, AloneLayout, AloneTarget, number>
  implements Pick<Showings, "solver">
{
  readonly #lines: HTMLElement;
  readonly #layer = layerKeeper<State>();
  /** What the tutor showed of the solver, at the version it showed it for. */
  #tutor?: Tutor<State, Move> & { readonly version: number; readonly shows: Set<Shown> };

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "alone");
    this.#lines = doc.createElement("p");
    this.#lines.className = "solver";
    this.#lines.hidden = true;
  }

  solver(shown: Shown, answers: Answers<State, Move>, version: number): void {
    if (this.#tutor?.version !== version) this.#tutor = { version, answers, shows: new Set() };
    this.#tutor.shows.add(shown);
    this.lay();
  }

  override clear(): void {
    this.#tutor = undefined;
    super.clear();
  }

  protected override below(): readonly HTMLElement[] {
    return [this.#lines];
  }

  protected override refuses(): boolean {
    return true;
  }

  protected override barWords(): readonly string[] {
    const l = this.layout;
    return l === undefined ? [] : aloneRefusals(l.name, this.lang);
  }

  protected override undoes(scene: Scene): boolean {
    return aloneUndoes(scene);
  }

  protected override buttons(scene: Scene): readonly string[] {
    return (aloneParts(scene) ?? []).flatMap((part) => (part.of === "button" ? [part.id] : []));
  }

  // The labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // No lesson's step hides a part of a picture, and the room of its buttons stays.
  protected laidOut(scene: Scene, width: number): AloneLayout {
    return aloneLayout(scene, width);
  }

  protected shown(view: Seen, l: AloneLayout): readonly StagePart[] {
    return l.picture.parts(view.state, this.lang, this.chosen);
  }

  protected reach(view: Seen, l: AloneLayout): readonly AloneTarget[] {
    return l.picture.targets(view.state, this.chosen);
  }

  protected turned(): void {
    if (this.#tutor?.version !== this.view?.version) this.#tutor = undefined;
  }

  // A tap plays its target's move, or chooses the card the next tap joins; a second tap on the card
  // chosen lets it go. A move taken lays another state, which lets the card go too.
  protected entered(_view: Seen, l: AloneLayout, target: AloneTarget): void {
    if (target.card !== undefined) {
      this.refuse("");
      this.chosen = this.chosen === target.card ? undefined : target.card;
      this.owed = true;
      this.lay();
      return;
    }
    const taken = target.plays === undefined ? undefined : this.surface.play(target.plays);
    const reason = target.refused ?? (taken?.ok === false ? taken.reason : undefined);
    this.tell(
      reason === undefined ? "" : aloneRefused(l.name, reason, this.lang),
      reason !== undefined,
    );
    this.lay();
  }

  #fitted(drawn: Fitted): SVGElement {
    return drawn.room === undefined ? this.figure(drawn) : this.roomed(drawn, drawn.room);
  }

  protected draw(view: Seen, l: AloneLayout, cursor: string | undefined): Laid {
    const w = aloneWords(this.lang);
    const lines = barLines(text(this.lang), view.lesson?.solver, this.#tutor, (layers) =>
      this.#layer(view, view.state, layers),
    );
    this.#lines.textContent = lines.join(" — ");
    this.#lines.hidden = lines.length === 0;
    const marks = allMarks<State, Move>(
      ({ move }) => aloneMoveParts(move),
      view.lesson,
      this.#tutor,
      this.highlights,
      cursor,
    );
    const boxes = this.boxes(view, l);
    return {
      label: alonePanel(view.scene, this.lang),
      keys: w.keys,
      figures: [
        ...l.picture.shown(view.state, this.lang, this.chosen).map((drawn) => this.#fitted(drawn)),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
        ...stepPills(marks, boxes, l).map((drawn) => this.figure(drawn)),
      ],
    };
  }
}
