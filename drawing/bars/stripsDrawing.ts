// The panel of bars over strips as SVG in the widget's document: the strips and what stands round
// them, the taps and keys as moves, the tutor's showing of the answer, the marks, and the line that
// says why a cut was refused. What lies where, what a touch means and what a state shows are worked
// out in strips.ts, stripsGesture.ts and stripsShown.ts; the rest is the panel every kind shares.
import type { StripsMove, StripsScene, StripsState } from "../../kinds/bars/stripsKind.js";
import { stripsParts } from "../../kinds/bars/stripsParts.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { type StripsLayout, stripsLayout } from "./strips.js";
import {
  mayRefuse,
  refusals,
  refusedSaid,
  type StripsTarget,
  stripsTargets,
} from "./stripsGesture.js";
import { type StripsShowing, stripsFigures, stripsMarks, stripsReported } from "./stripsShown.js";
import { stripsRefusal, stripsSaid } from "./stripsText.js";

type Seen = View<StripsScene, StripsState, StripsMove>;

export class StripsDrawing extends ShowingPanelDrawing<
  StripsScene,
  StripsState,
  StripsMove,
  StripsLayout,
  StripsTarget,
  never,
  StripsShowing
> {
  /** What the keys' cursor stood on before the view now being shown, by its role. */
  #under: string | undefined;

  constructor(doc: Document, surface: Surface<StripsMove>) {
    super(doc, surface, "bars", (_before, showing) => showing);
  }

  protected laidOut(
    scene: StripsScene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): StripsLayout {
    const state = this.view?.state ?? {};
    return stripsLayout(scene, state, width, { lang: this.lang, hidden, hosted });
  }

  protected override buttons(scene: StripsScene): readonly string[] {
    return stripsParts(scene, []).flatMap((part) =>
      part.of === "button" || part.of === "number" ? [part.id] : [],
    );
  }

  protected shown(view: Seen, l: StripsLayout): readonly StagePart[] {
    return stripsReported(l, view.scene, view.state, this.showing(view), this.lang);
  }

  protected reach(_view: Seen, l: StripsLayout): readonly StripsTarget[] {
    return stripsTargets(l);
  }

  protected override refuses(scene: StripsScene): boolean {
    return mayRefuse(scene);
  }

  protected override barWords(scene: StripsScene): readonly string[] {
    return refusals(scene, this.lang);
  }

  override show(view: Seen, change: Change<StripsMove>): void {
    this.#under = this.aimed?.role;
    super.show(view, change);
    this.#under = undefined;
  }

  // A state lays the strips' parts anew; the cursor stays on what does what it stood on did, since a
  // move renames the part a tap crosses out next.
  protected turned(scene: boolean, state: boolean): void {
    if (scene) return;
    if (state) this.relay();
    const l = this.layout;
    const under =
      l === undefined ? undefined : stripsTargets(l).find((t) => t.role === this.#under);
    if (under !== undefined) this.refocus(under.id);
  }

  // The buttons are as wide as their words, and the parts' labels are the interface's.
  protected override spoken(): void {
    this.owed = true;
    this.relay();
  }

  override shows(showing: StripsShowing, version: number): void {
    this.owed = true;
    super.shows(showing, version);
  }

  override clear(): void {
    if (this.view !== undefined && this.showing(this.view) !== undefined) this.owed = true;
    super.clear();
  }

  protected entered(view: Seen, _l: StripsLayout, target: StripsTarget): void {
    if (target.move === null) {
      if (this.surface.undo()) this.say("");
      else this.refuse(stripsRefusal("no-undo", this.lang));
    } else {
      const taken = this.surface.play(target.move);
      if (taken.ok) this.#say(target);
      else this.refuse(refusedSaid(view.scene, target, taken.reason, this.lang));
    }
    this.lay();
  }

  // What a tap did, to a screen reader: the look of the strip it cut or took from, or of the part.
  #say(target: StripsTarget): void {
    const [view, l] = [this.view, this.layout];
    if (view === undefined || l === undefined) return;
    const { move } = target;
    const id =
      move !== null && "cut" in move
        ? move.cut.bar
        : move !== null && "take" in move
          ? move.take.bar
          : target.id;
    const part = this.shown(view, l).find((one) => one.id === id);
    if (part !== undefined) this.say([part.label, part.look].filter((w) => w !== "").join(", "));
  }

  protected draw(view: Seen, l: StripsLayout, cursor: string | undefined): Laid {
    const words = stripsSaid(this.lang);
    const showing = this.showing(view);
    const boxes = new Map(this.shown(view, l).map((part) => [part.id, part.box] as const));
    // The keys' cursor frames the whole of what a tap there takes, a run of parts.
    const aimed = stripsTargets(l).find((target) => target.id === cursor);
    if (aimed !== undefined) boxes.set(aimed.id, aimed.box);
    const marks = stripsMarks(showing, view.lesson, this.highlights, cursor);
    return {
      label: words.panel,
      keys: words.keys,
      figures: [
        ...stripsFigures(l, view.scene, showing).map((figure) => this.figure(figure)),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }
}
