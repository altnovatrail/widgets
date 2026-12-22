// The panel of tree as SVG in the widget's document. In the mode of ways: the choices, each group's
// label over its things, a hairline, the options' pills and their pictures; the state over them —
// the root's dot, the nodes laid in their cells, the branches of each node grown, a leaf joined
// faded with "=", the tick cells, the option chosen ringed —; the solver's showings the tutor asks,
// the tree laid whole and faded where not grown, the ways numbered, the leaves struck out and the
// answer ringed. In the mode of coins: the shelf, the holders and their coins, the strip, the tray
// and the options; the state over them — the coins taken, rings in their holders and coins in the
// tray, the value tried on the hidden coins, the option and the holder chosen ringed —; the
// solver's showings, the counting on in badges, a payment faded in the tray, the hidden coins'
// value and the ways to pay in rows under the options, for which the panel grows at its foot. In
// both, the marks over them — a lesson's parts and its next tap, the tutor's highlights, a run of
// neighbouring nodes one outline, and the keys' cursor —; and the learner's taps and keys as moves;
// over a scene whose coins the learner moves, the learner's undo and reset, PanelDrawing's.
// A fork's option lays the tree anew in its order, every node where it stays in it. What lies
// where, what a state and a showing lay and what a touch means are worked out in modes.ts and the
// modules it names, showings.ts, gesture.ts and marks.ts; the document, its touch, keys, camera,
// frames and the showings kept by their version are the panel's every kind shares,
// panelDrawing.ts; this module lays what is the kind's own.
import type { Move, Scene, State } from "../../kinds/tree/kind.js";
import type { Surface, View } from "../../shell/widget.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { coinsShownLaid, coinsShownSaid } from "./coinsShowings.js";
import { reachOf, type Target, tapSaid } from "./gesture.js";
import type { Layout } from "./layout.js";
import { outlined, panelMarks } from "./marks.js";
import {
  figuresAt,
  isCoins,
  laidFor,
  outgrown,
  partsAt,
  type TreeLayout,
  undoes,
} from "./modes.js";
import { joined, markBoxes, type Showing, shownLaid, shownSaid } from "./showings.js";
import { said } from "./text.js";

type Seen = View<Scene, State, Move>;

export class TreeDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  TreeLayout,
  Target,
  never,
  Showing
> {
  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "tree", joined);
  }

  protected override undoes(scene: Scene): boolean {
    return undoes(scene);
  }

  // The tree is laid in the order the state holds: a fork's grow-all may lay it in the other; and
  // whole under a showing that lays it so, where the scene's moves leave some of it undrawn. Coins
  // keep room under the options for the rows of the ways to pay a showing lays. The options a
  // lesson's step hides are not laid.
  protected laidOut(scene: Scene, width: number, hidden: readonly string[]): TreeLayout {
    const view = this.view;
    const showing = view === undefined ? undefined : this.showing(view);
    const rows = showing?.rows ?? [];
    return laidFor(
      scene,
      width,
      view?.state ?? {},
      rows.map((row) => row.length),
      hidden,
      showing?.whole,
    );
  }

  protected shown(view: Seen, l: TreeLayout): readonly StagePart[] {
    const parts = partsAt(l, view.scene, view.state, this.lang);
    const showing = this.showing(view);
    if (showing === undefined) return parts;
    return isCoins(l)
      ? coinsShownSaid(l, view.scene, view.state, parts, showing, this.lang)
      : shownSaid(parts, showing, this.lang);
  }

  protected reach(view: Seen, l: TreeLayout): readonly Target[] {
    return reachOf(l, view.scene, view.state);
  }

  // A new state in another order lays the tree anew, and so does one past a showing that laid whole a
  // tree partly undrawn, or the rows of the ways to pay, which go with the state before; any other
  // keeps every node and every coin where it stands.
  protected turned(scene: boolean, state: boolean): void {
    const view = this.view;
    const l = this.layout;
    if (!state || scene || view === undefined) return;
    if (l === undefined || (isCoins(l) ? l.rows.length > 0 : this.#outgrown(view, l))) {
      this.relay();
    }
  }

  /** Whether the tree laid no longer stands as the view and its showing ask. */
  #outgrown(view: Seen, l: Layout): boolean {
    return outgrown(l, view.scene, view.state, this.showing(view)?.whole ?? false);
  }

  // A showing of ways lays whole a tree the scene's moves leave partly undrawn, and clear lays it as
  // before. The rows of the ways to pay take room under the options, which a showing of coins lays
  // and clear takes away; nothing above them moves, and a showing that lays no other rows keeps the
  // layout and the camera's framing as they are.
  protected override reshown(): void {
    const view = this.view;
    const l = this.layout;
    if (view === undefined || l === undefined) return;
    if (!isCoins(l)) {
      if (this.#outgrown(view, l)) this.relay();
      return;
    }
    const rows = (this.showing(view)?.rows ?? []).map((row) => row.length).join(",");
    if (rows !== l.ways.map((row) => row.length).join(",")) this.relay();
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
  protected entered(_view: Seen, _l: TreeLayout, target: Target): void {
    const taken = this.surface.play(target.move);
    const view = this.view;
    const l = this.layout;
    if (view === undefined || l === undefined) return;
    this.say(taken.ok ? tapSaid(target, this.shown(view, l)) : "");
    this.lay();
  }

  protected draw(view: Seen, l: TreeLayout, cursor: string | undefined): Laid {
    const words = said(this.lang);
    const state = figuresAt(l, view.scene, view.state);
    const parts = this.shown(view, l);
    const showing = this.showing(view);
    let shown: ReturnType<typeof coinsShownLaid> | ReturnType<typeof shownLaid> | undefined;
    if (showing !== undefined) {
      shown = isCoins(l)
        ? coinsShownLaid(l, view.scene, view.state, showing)
        : shownLaid(l, view.scene, view.state, showing);
    }
    const marks = panelMarks(view.lesson, this.highlights, cursor, shown?.marks, view.scene);
    const rows = shown !== undefined && "rows" in shown ? shown.rows : new Map();
    const run = isCoins(l)
      ? { marks, boxes: new Map([...parts.map((part) => [part.id, part.box] as const), ...rows]) }
      : outlined(marks, markBoxes(l, parts, showing), new Set(l.nodes.keys()));
    return {
      label: isCoins(l) ? words.coins : words.panel,
      keys: words.keys,
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        // Each holder's frame, in the shared look of holders, under its coins.
        ...(isCoins(l) ? l.holders : [])
          .filter((h) => h.figures.length > 0)
          .map((h) => {
            const frame = this.el("g", `holder ${h.holder.look}`, {});
            frame.append(...h.figures.map((drawn) => this.figure(drawn)));
            return frame;
          }),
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
