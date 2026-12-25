// The panel of bars over points as SVG in the widget's document: the rows of heads, the points now
// and the total, the taps and keys as moves, the tutor's showing of the answer, the marks, and the
// line that says why a swap was refused. What lies where and what a touch means are worked out in
// points.ts, what a state shows in pointsShown.ts; the rest is the panel every kind shares.
import type { PointsMove, PointsScene, PointsState } from "../../kinds/bars/points.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import {
  keptTarget,
  mayFall,
  type PointsLayout,
  type PointsTarget,
  pointsLayout,
  pointsTargets,
} from "./points.js";
import {
  type PointsShowing,
  pointsFigures,
  pointsMarks,
  pointsReported,
  pointsWords,
} from "./pointsShown.js";
import { pointsRefusal, pointsSaid } from "./pointsText.js";

type Seen = View<PointsScene, PointsState, PointsMove>;

export class PointsDrawing extends ShowingPanelDrawing<
  PointsScene,
  PointsState,
  PointsMove,
  PointsLayout,
  PointsTarget,
  never,
  PointsShowing
> {
  /** What the keys' cursor stood on before the view now being shown. */
  #under: PointsTarget | undefined;

  constructor(doc: Document, surface: Surface<PointsMove>) {
    super(doc, surface, "bars", (_before, showing) => showing);
  }

  protected laidOut(scene: PointsScene, width: number, hidden: readonly string[]): PointsLayout {
    return pointsLayout(scene, this.view?.state ?? {}, width, { lang: this.lang, hidden });
  }

  protected shown(view: Seen, l: PointsLayout): readonly StagePart[] {
    return pointsReported(l, view.scene, this.showing(view), this.lang);
  }

  protected reach(_view: Seen, l: PointsLayout): readonly PointsTarget[] {
    return pointsTargets(l);
  }

  protected override refuses(scene: PointsScene): boolean {
    return mayFall(scene);
  }

  protected override barWords(): readonly string[] {
    return [pointsRefusal("below-zero", this.lang)];
  }

  override show(view: Seen, change: Change<PointsMove>): void {
    this.#under = this.aimed;
    super.show(view, change);
    this.#under = undefined;
  }

  // A swap takes a card from one row to the other: the cursor stays on a card that does the same.
  protected turned(scene: boolean, state: boolean): void {
    if (scene) return;
    if (state) this.relay();
    const l = this.layout;
    if (l === undefined || this.#under === undefined) return;
    const kept = keptTarget(pointsTargets(l), this.#under);
    if (kept !== undefined) this.refocus(kept.id);
  }

  // The names and the line of the points are laid by their words' widths.
  protected override spoken(): void {
    this.owed = true;
    this.relay();
  }

  override shows(showing: PointsShowing, version: number): void {
    this.owed = true;
    super.shows(showing, version);
  }

  override clear(): void {
    if (this.view !== undefined && this.showing(this.view) !== undefined) this.owed = true;
    super.clear();
  }

  protected entered(_view: Seen, _l: PointsLayout, target: PointsTarget): void {
    const taken = this.surface.play(target.move);
    if (taken.ok) this.#say(target);
    else this.refuse(pointsRefusal(taken.reason, this.lang));
    this.lay();
  }

  // What a tap did, to a screen reader: the option, or each kind's cards and the points now.
  #say({ id, move }: PointsTarget): void {
    const [view, l] = [this.view, this.layout];
    if (view === undefined || l === undefined) return;
    const said = this.shown(view, l).filter((part) =>
      "choose" in move
        ? part.id === id
        : l.numbers.some((one) => one.id === part.id) ||
          view.scene.kinds.some((one) => one.id === part.id),
    );
    this.say(said.map(({ label, look }) => (look === "" ? label : `${label}, ${look}`)).join("; "));
  }

  protected draw(view: Seen, l: PointsLayout, cursor: string | undefined): Laid {
    const { panel, keys } = pointsSaid(this.lang);
    const showing = this.showing(view);
    const boxes = new Map(this.shown(view, l).map((part) => [part.id, part.box] as const));
    const marks = pointsMarks(view.scene, showing, view.lesson, this.highlights, cursor);
    return {
      label: panel,
      keys,
      figures: [
        ...pointsFigures(l, showing).map((figure) => this.figure(figure)),
        ...pointsWords(l).map(({ drawn, room }) => this.roomed(drawn, room)),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }
}
