// The panel of tree as SVG in the widget's document, in the mode of ways: the choices, each group's
// label over its things, a hairline, the options' pills and their pictures; the state over them —
// the root's dot, the nodes laid in their cells, the branches of each node grown, a leaf joined
// faded with "=", the tick cells, the option chosen ringed —; the marks over them — a lesson's parts
// and its next tap, the tutor's highlights and the keys' cursor —; and the learner's taps and keys
// as moves. A fork's option lays the tree anew in its order, every node where it stays in it. What
// lies where, what a state lays and what a touch means are worked out in layout.ts, shown.ts,
// gesture.ts and marks.ts; the document, its touch, keys, camera and frames are the panel's every
// kind shares, panelDrawing.ts; this module lays what is the kind's own. A scene of coins lays a
// bare panel until its own.
import { type Move, orderOf, type Scene, type State } from "../../kinds/tree/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, PanelDrawing } from "../panelDrawing.js";
import { type Target, tapSaid, targets } from "./gesture.js";
import { inWays, type Layout, layout, unlaid } from "./layout.js";
import { panelMarks } from "./marks.js";
import { partsOf, shownFigures } from "./shown.js";
import { said } from "./text.js";

type Seen = View<Scene, State, Move>;

export class TreeDrawing extends PanelDrawing<Scene, State, Move, Layout, Target> {
  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "tree");
  }

  // The tree is laid in the order the state holds: a fork's grow-all may lay it in the other.
  protected laidOut(scene: Scene, width: number): Layout {
    if (!inWays(scene)) return unlaid(width, scene.order);
    return layout(scene, width, orderOf(scene, this.view?.state ?? {}));
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return partsOf(l, view.scene, view.state, this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(l, view.scene, view.state);
  }

  // A new state in another order lays the tree anew; any other keeps every node where it stands.
  protected turned(scene: boolean, state: boolean): void {
    const view = this.view;
    if (!state || scene || view === undefined) return;
    if (this.layout?.order !== orderOf(view.scene, view.state)) this.relay();
  }

  // The parts' labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // A tap's move played — the panel holds nothing chosen, and the rules refuse no target's move —,
  // and the part it acted on said as it stands; a tap the shell refuses, as on a widget failed,
  // says nothing.
  protected entered(_view: Seen, _l: Layout, target: Target): void {
    const taken = this.surface.play(target.move);
    const view = this.view;
    const l = this.layout;
    if (view === undefined || l === undefined) return;
    this.say(taken.ok ? tapSaid(target, this.shown(view, l)) : "");
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const words = said(this.lang);
    const state = shownFigures(l, view.scene, view.state);
    const marks = panelMarks(view.lesson, this.highlights, cursor);
    const boxes = new Map(this.shown(view, l).map((part) => [part.id, part.box] as const));
    return {
      label: inWays(view.scene) ? words.panel : words.coins,
      keys: words.keys,
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        ...state.figures.map((drawn) => this.figure(drawn)),
        ...state.stamps.map((stamp) => this.stamp(stamp)),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }
}
