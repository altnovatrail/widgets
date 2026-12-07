// The panel of tree as SVG in the widget's document, in the mode of ways: the choices, each group's
// label over its things, a hairline, the options' pills and their pictures; the state over them —
// the root's dot, the nodes laid in their cells, the branches of each node grown, a leaf joined
// faded with "=", the tick cells, the option chosen ringed —; the solver's showings the tutor asks,
// the tree laid whole and faded where not grown, the ways numbered, the leaves struck out and the
// answer ringed; the marks over them — a lesson's parts and its next tap, the tutor's highlights,
// a run of neighbouring nodes one outline, and the keys' cursor —; and the learner's taps and keys
// as moves. A fork's option lays the tree anew in its order, every node where it stays in it. What
// lies where, what a state and a showing lay and what a touch means are worked out in layout.ts,
// shown.ts, showings.ts, gesture.ts and marks.ts; the document, its touch, keys, camera, frames and
// the showings kept by their version are the panel's every kind shares, panelDrawing.ts; this
// module lays what is the kind's own. A scene of coins lays a bare panel until its own.
import { type Move, orderOf, type Scene, type State } from "../../kinds/tree/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { type Target, tapSaid, targets } from "./gesture.js";
import { inWays, type Layout, layout, unlaid } from "./layout.js";
import { outlined, panelMarks } from "./marks.js";
import { joined, markBoxes, type Showing, shownLaid, shownSaid } from "./showings.js";
import { partsOf, shownFigures } from "./shown.js";
import { said } from "./text.js";

type Seen = View<Scene, State, Move>;

export class TreeDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  Layout,
  Target,
  never,
  Showing
> {
  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "tree", joined);
  }

  // The tree is laid in the order the state holds: a fork's grow-all may lay it in the other.
  protected laidOut(scene: Scene, width: number): Layout {
    if (!inWays(scene)) return unlaid(width, scene.order);
    return layout(scene, width, orderOf(scene, this.view?.state ?? {}));
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const parts = partsOf(l, view.scene, view.state, this.lang);
    const showing = this.showing(view);
    return showing === undefined ? parts : shownSaid(parts, showing, this.lang);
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

  // A showing says the ways and the answer on the parts under it, and clear takes the words away:
  // the shell is owed word of the parts.
  override shows(showing: Showing, version: number): void {
    this.owed = true;
    super.shows(showing, version);
  }

  override clear(): void {
    const view = this.view;
    if (view !== undefined && this.showing(view) !== undefined) this.owed = true;
    super.clear();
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
    const showing = this.showing(view);
    const shown = showing === undefined ? undefined : shownLaid(l, view.scene, view.state, showing);
    const run = outlined(
      panelMarks(view.lesson, this.highlights, cursor, shown?.marks),
      markBoxes(l, this.shown(view, l), showing),
      new Set(l.nodes.keys()),
    );
    return {
      label: inWays(view.scene) ? words.panel : words.coins,
      keys: words.keys,
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        ...state.figures.map((drawn) => this.figure(drawn)),
        ...state.stamps.map((stamp) => this.stamp(stamp)),
        // The faded nodes under the numbers and strokes laid on them.
        ...(shown?.stamps ?? []).map((stamp) => this.stamp(stamp)),
        ...(shown?.figures ?? []).map((drawn) => this.figure(drawn)),
        ...this.marked(run.marks, run.boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }
}
