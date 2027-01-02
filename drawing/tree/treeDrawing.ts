// The panel of tree as SVG in the widget's document. In the mode of ways: the choices, each group's
// label over its things, a hairline, the options' pills and their pictures; the state over them —
// the root's dot, the nodes laid in their cells, the branches of each node grown, a leaf joined
// faded with "=", the tick cells, the option chosen ringed —; the solver's showings the tutor asks,
// the tree laid whole and faded where not grown, the ways numbered, the leaves struck out and the
// answer ringed. In the mode of coins: the shelf, the holders and their coins, the strip, the tray
// and the options; the state over them — the coins taken, rings in their holders and coins in the
// tray, the value tried on the hidden coins, the option and the holder chosen ringed —; the
// solver's showings, the counting on in badges, a payment faded in the tray, the hidden coins'
// value and the ways to pay in rows under the options, for which the panel grows at its foot; and,
// beside a table of the ways, the button that keeps the tray's payment, the ways kept in the
// table's lines and, on the line under the panel, why the rules kept none. In the mode of places the
// rows, the branch drawn and the button, in those of equal cases their own pictures, and in that of matches the table and its points, with the
// working of the answer at the foot. In all, the marks over
// them — a lesson's parts and its next tap, the tutor's highlights, a run of neighbouring nodes one
// outline, and the keys' cursor —; and the learner's taps and keys as moves; over a scene whose
// coins the learner moves, the learner's undo and reset, PanelDrawing's. A fork's option lays the
// tree anew in its order, every node where it stays in it. What lies where, what a state and a
// showing lay and what a touch means are worked out in modes.ts and the modules it names,
// showings.ts, gesture.ts and marks.ts; the document, its touch, keys, camera, frames and the
// showings kept by their version are the panel's every kind shares, panelDrawing.ts; this module
// lays what is the kind's own.

import { inCases } from "../../kinds/tree/cases.js";
import { OPEN, SAME } from "../../kinds/tree/choices.js";
import { takenCount } from "../../kinds/tree/coins.js";
import { type Move, type Scene, type State, takenIn } from "../../kinds/tree/kind.js";
import { countPart, mostEnds } from "../../kinds/tree/middle.js";
import { ALL } from "../../kinds/tree/partners.js";
import { KEEP } from "../../kinds/tree/table.js";
import type { Surface, View } from "../../shell/widget.js";
import { words as written } from "../line/shapes.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { boardShownLaid, boardShownSaid } from "./boardShowings.js";
import { boardWords } from "./boardText.js";
import { casesMarks, casesShownSaid } from "./casesPanel.js";
import { casesName, casesRefused } from "./casesText.js";
import type { CoinsLayout } from "./coinsLayout.js";
import { coinsShownLaid, coinsShownSaid } from "./coinsShowings.js";
import { reachOf, type Target, tapSaid } from "./gesture.js";
import type { Layout } from "./layout.js";
import { outlined, panelMarks } from "./marks.js";
import {
  figuresAt,
  isBoard,
  isCases,
  isCoins,
  isWays,
  laidFor,
  outgrown,
  partsAt,
  rowsLaid,
  rowsShown,
  type TreeLayout,
  undoes,
} from "./modes.js";
import { labelRoom } from "./placesShown.js";
import { joined, markBoxes, type Showing, shownLaid, shownSaid } from "./showings.js";
import { TABLE_SIZES } from "./tableLayout.js";
import { keepRefused, keepWords, said } from "./text.js";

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

  /** The line of the table a payment refused repeats, ringed until the next view or tap. */
  #again: string | undefined;

  protected override undoes(scene: Scene): boolean {
    return undoes(scene);
  }

  protected override refuses(scene: Scene): boolean {
    const { cases } = scene;
    return (
      scene.keep || (cases?.mode === "partners" && cases.own.length > 0 && cases.plays.has("swap"))
    );
  }

  protected override barWords(scene: Scene): readonly string[] {
    if (this.refuses(scene) && !scene.keep) return [casesRefused("own-partner", this.lang)];
    return scene.keep ? keepWords(this.lang) : [];
  }

  protected override buttons(scene: Scene): readonly string[] {
    if (scene.keep) return [KEEP];
    const { cases } = scene;
    if (cases?.mode === "partners") return [ALL];
    if (cases?.mode === "middle") {
      return Array.from({ length: mostEnds(cases) + 1 }, (_, n) => countPart(n));
    }
    return scene.open || scene.same ? [OPEN, SAME] : [];
  }

  // The tree is laid in the order the state holds: a fork's grow-all may lay it in the other; and
  // whole under a showing that lays it so, where the scene's moves leave some of it undrawn. Coins
  // keep room under the options for the rows of the ways to pay a showing lays. The options a
  // lesson's step hides are not laid.
  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): TreeLayout {
    const view = this.view;
    const showing = view === undefined ? undefined : this.showing(view);
    return laidFor(
      scene,
      width,
      view?.state ?? {},
      rowsShown(showing),
      hidden,
      showing?.whole,
      hosted,
    );
  }

  protected shown(view: Seen, l: TreeLayout): readonly StagePart[] {
    const showing = this.showing(view);
    const parts = partsAt(l, view.scene, view.state, this.lang, showing?.answered);
    if (showing === undefined) return parts;
    if (isCases(l)) return casesShownSaid(parts, showing, this.lang);
    if (isBoard(l)) return boardShownSaid(l, view.scene, view.state, parts, showing, this.lang);
    return isCoins(l)
      ? coinsShownSaid(l, view.scene, view.state, parts, showing, this.lang)
      : shownSaid(parts, showing, this.lang);
  }

  protected reach(view: Seen, l: TreeLayout): readonly Target[] {
    return reachOf(l, view.scene, view.state);
  }

  // A new state in another order lays the tree anew, and so does one past a showing that laid whole a
  // tree partly undrawn, or the rows of the ways to pay or the working of an answer, which go with the state before; any other
  // keeps every node and every coin where it stands.
  protected turned(scene: boolean, state: boolean): void {
    this.#again = undefined;
    const view = this.view;
    const l = this.layout;
    if (!state || scene || view === undefined) return;
    if (l === undefined || (isWays(l) ? this.#outgrown(view, l) : rowsLaid(l).length > 0)) {
      this.relay();
    }
  }

  /** Whether the tree laid no longer stands as the view and its showing ask. */
  #outgrown(view: Seen, l: Layout): boolean {
    return outgrown(l, view.scene, view.state, this.showing(view)?.whole ?? false);
  }

  // A showing of ways lays whole a tree the scene's moves leave partly undrawn, and clear lays it as
  // before. The rows of the ways to pay take room under the options, which a showing of coins lays
  // and clear takes away, and so does the working of an answer on places and on matches; nothing above them moves, and a showing that lays no other rows keeps the
  // layout and the camera's framing as they are.
  protected override reshown(): void {
    const view = this.view;
    const l = this.layout;
    if (view === undefined || l === undefined) return;
    if (isWays(l)) {
      if (this.#outgrown(view, l)) this.relay();
      return;
    }
    const rows = rowsShown(this.showing(view)).join(",");
    if (rows !== rowsLaid(l).join(",")) this.relay();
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

  // A tap's move played — the panel holds nothing chosen —, and the part it acted on said as it
  // stands. The rules refuse one target's move alone, a payment kept that is not the price or
  // stands in the table: why is said under the panel, and the line it repeats ringed. A tap the
  // shell refuses, as on a widget failed, says nothing.
  protected entered(_view: Seen, _l: TreeLayout, target: Target): void {
    const taken = this.surface.play(target.move);
    const view = this.view;
    const l = this.layout;
    if (view === undefined || l === undefined) return;
    if (taken.ok) this.tell(tapSaid(target, this.shown(view, l)), false);
    else {
      const why = inCases(view.scene) ? casesRefused : keepRefused;
      this.tell(why(taken.reason, this.lang), true);
      this.#again = taken.reason === "kept" ? target.said : undefined;
    }
    this.lay();
  }

  // The button that keeps the tray's payment, quiet while the tray holds no coin taken, its words
  // kept to it; and the ring round the line of the table a payment refused repeats.
  #keeping(view: Seen, l: CoinsLayout): SVGElement[] {
    const { coins } = view.scene;
    const { keep: box, table } = l;
    if (coins === null || box === null) return [];
    const { size } = TABLE_SIZES[l.device].button;
    const quiet = takenCount(takenIn(coins, view.state)) === 0 ? " quiet" : "";
    const face = written(
      `button-face${quiet}`,
      box.x + box.width / 2,
      box.y + box.height / 2,
      size,
      said(this.lang).keep,
    );
    const again = table?.lines.find((way) => way.id === this.#again);
    return [
      this.rect(`button${quiet}`, box, box.height / 2),
      this.roomed(face, box.width - size),
      ...(again === undefined ? [] : [this.rect("way-again", again.box, 6)]),
    ];
  }

  /** The panel's name for a screen reader, by its mode. */
  #name(l: TreeLayout, scene: Scene): string {
    if (inCases(scene)) return casesName(scene, this.lang);
    if ("places" in l) return boardWords(this.lang).places;
    if ("teams" in l) return boardWords(this.lang).matches;
    return isCoins(l) ? said(this.lang).coins : said(this.lang).panel;
  }

  protected draw(view: Seen, l: TreeLayout, cursor: string | undefined): Laid {
    const words = said(this.lang);
    const showing = this.showing(view);
    const state = figuresAt(l, view.scene, view.state, this.lang, showing?.answered);
    const parts = this.shown(view, l);
    let shown: ReturnType<typeof coinsShownLaid> | ReturnType<typeof shownLaid> | undefined;
    if (showing !== undefined && !isCases(l)) {
      if (isBoard(l)) shown = boardShownLaid(l, view.scene, view.state, showing);
      else if (isCoins(l)) shown = coinsShownLaid(l, view.scene, view.state, showing);
      else shown = shownLaid(l, view.scene, view.state, showing);
    }
    const marks = panelMarks(
      view.lesson,
      this.highlights,
      cursor,
      isCases(l) ? casesMarks(showing) : shown?.marks,
      view.scene,
    );
    const rows = shown !== undefined && "rows" in shown ? shown.rows : new Map();
    const run = isWays(l)
      ? outlined(marks, markBoxes(l, parts, showing), new Set(l.nodes.keys()))
      : { marks, boxes: new Map([...parts.map((part) => [part.id, part.box] as const), ...rows]) };
    return {
      label: this.#name(l, view.scene),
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
        ...state.figures.map((drawn) => {
          const room = "places" in l ? labelRoom(l, drawn) : (drawn.room ?? null);
          return room === null ? this.figure(drawn) : this.roomed(drawn, room);
        }),
        ...state.stamps.map((stamp) => this.stamp(stamp)),
        ...(isCoins(l) ? this.#keeping(view, l) : []),
        // The faded nodes under the numbers and strokes laid on them.
        ...(shown?.stamps ?? []).map((stamp) => this.stamp(stamp)),
        ...(shown?.figures ?? []).map((drawn) => this.figure(drawn)),
        ...this.marked(run.marks, run.boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }
}
